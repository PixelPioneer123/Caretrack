const express = require("express"); // Creates a separate router to manage patient-related URLs.
const router = express.Router();

const patientController = require("../controllers/patientController");

// Import authentication and authorization middleware
const {
    authenticateToken,
    authorizeRole
} = require("../middleware/authMiddleware");

// POST - Register a new patient (Public route)
router.post("/", patientController.createPatient);

// POST - Patient login (Public route)
router.post("/login", patientController.loginPatient);

// GET all patients (Admin only)
router.get(
    "/",
    authenticateToken,
    authorizeRole("admin"),
    patientController.getAllPatients
);
// authenticateToken checks whether the user has a valid JWT token.
// authorizeRole("admin") checks whether the authenticated user has the admin role.

// GET logged-in patient's own profile.
// IMPORTANT: must be declared BEFORE "/:id", otherwise Express treats "me" as an id.
router.get(
    "/me",
    authenticateToken,
    patientController.getMyProfile
);

// GET patient by ID (Authenticated users only)
router.get(
    "/:id",
    authenticateToken,
    patientController.getPatientById
);

// PUT - Update own patient profile (patient only; ownership checked in controller)
router.put(
    "/:id",
    authenticateToken,
    patientController.updatePatient
);

// DELETE - Deactivate patient account (Admin only)
router.delete(
    "/:id",
    authenticateToken,
    authorizeRole("admin"),
    patientController.deletePatient
);

module.exports = router; // module.exports makes this router available to app.js.


// URL → Route → Middleware → Controller → Service → MySQL


