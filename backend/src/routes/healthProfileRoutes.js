const express = require("express");
const router = express.Router();

const controller = require("../controllers/healthProfileController");
const { authenticateToken } = require("../middleware/authMiddleware");

// The logged-in patient's own health profile (questionnaire answers)
router.get("/", authenticateToken, controller.getMyHealthProfile);
router.put("/", authenticateToken, controller.saveMyHealthProfile);

module.exports = router;
