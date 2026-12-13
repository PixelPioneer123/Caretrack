const dashboardService = require("../services/adminDashboardService");

const getOverview = async (req, res) => {
    try {
        const data = await dashboardService.getOverview();
        return res.status(200).json({ success: true, data });
    } catch (error) {
        console.error("Admin dashboard overview error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve dashboard overview."
        });
    }
};

const getUserCounts = async (req, res) => {
    try {
        const data = await dashboardService.getUserCounts();
        return res.status(200).json({ success: true, count: data.length, data });
    } catch (error) {
        console.error("Admin dashboard user-count error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve user statistics."
        });
    }
};

const getRecentRegistrations = async (req, res) => {
    try {
        const limit = req.query.limit || 10;
        const data = await dashboardService.getRecentRegistrations(limit);
        return res.status(200).json({ success: true, count: data.length, data });
    } catch (error) {
        console.error("Admin recent-registrations error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve recent registrations."
        });
    }
};

const getRecentActivityLogs = async (req, res) => {
    try {
        const limit = req.query.limit || 20;
        const result = await dashboardService.getRecentActivityLogs(limit);
        return res.status(200).json({
            success: true,
            available: result.available,
            count: result.data.length,
            data: result.data,
            message: result.available
                ? undefined
                : "Activity log table or supported operational columns were not found."
        });
    } catch (error) {
        console.error("Admin activity-log error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve administrative activity logs."
        });
    }
};

const getSystemSummary = async (req, res) => {
    try {
        const data = await dashboardService.getSystemSummary();
        return res.status(200).json({
            success: true,
            message: "Aggregate system counts only; no individual patient records are included.",
            data
        });
    } catch (error) {
        console.error("Admin system-summary error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve aggregate system summary."
        });
    }
};

module.exports = {
    getOverview,
    getUserCounts,
    getRecentRegistrations,
    getRecentActivityLogs,
    getSystemSummary
};
