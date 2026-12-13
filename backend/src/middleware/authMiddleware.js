const jwt = require("jsonwebtoken");
const pool = require("../config/db");

// Verify the token AND re-check the account in MySQL on every request.
// This immediately blocks deactivated accounts and prevents stale JWT roles.
const authenticateToken = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    const parts = authHeader ? authHeader.split(" ") : [];
    const token = parts.length === 2 && parts[0] === "Bearer" ? parts[1] : null;

    if (!token) {
        return res.status(401).json({
            success: false,
            message: "Access denied. A Bearer authentication token is required."
        });
    }

    try {
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is not configured.");
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const userId = Number(decoded.user_id);

        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication token."
            });
        }

        const [rows] = await pool.query(
            `SELECT user_id, full_name, email, role, account_status
             FROM users
             WHERE user_id = ?
             LIMIT 1`,
            [userId]
        );

        const account = rows[0];

        if (!account || account.account_status !== "active") {
            return res.status(401).json({
                success: false,
                message: "This account is inactive or no longer exists. Please log in again."
            });
        }

        // Use current database role, not the potentially stale role in the JWT.
        req.user = {
            user_id: account.user_id,
            full_name: account.full_name,
            email: account.email,
            role: account.role
        };

        return next();
    } catch (error) {
        if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired authentication token."
            });
        }

        console.error("Authentication middleware error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Unable to verify account authorization."
        });
    }
};

const authorizeRole = (...allowedRoles) => (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
        return res.status(403).json({
            success: false,
            message: "Access denied. Insufficient permissions."
        });
    }
    return next();
};

module.exports = { authenticateToken, authorizeRole };
