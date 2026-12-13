const express = require("express");
const router = express.Router();
const controller = require("../controllers/adminDashboardController");
const { authenticateToken, authorizeRole } = require("../middleware/authMiddleware");

router.use(authenticateToken, authorizeRole("admin"));

router.get("/overview", controller.getOverview);
router.get("/users", controller.getUserCounts);
router.get("/recent-registrations", controller.getRecentRegistrations);
router.get("/activity-logs", controller.getRecentActivityLogs);
router.get("/system-summary", controller.getSystemSummary);

module.exports = router;
