const express = require("express");
const cors = require("cors");
require("dotenv").config();
const patientRoutes = require("./routes/patientRoutes");
const medicalRecordRoutes = require("./routes/medicalRecordRoutes");
const adminDashboardRoutes = require("./routes/adminDashboardRoutes");
const healthProfileRoutes = require("./routes/healthProfileRoutes");

const app = express();


// Middleware
app.use(cors());
app.use(express.json());

//Patient Routes 
app.use("/api/patients", patientRoutes);

//medicalRecord Routes
app.use("/api/medical-records", medicalRecordRoutes);
app.use("/api/admin/dashboard", adminDashboardRoutes);
app.use("/api/health-profile", healthProfileRoutes);

//tells Express that every URL beginning with /api/patients should be handled by patientRoutes.

// Welcome route
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Chronic Care Management System API is running!"
    });
});

// Unknown URL -> JSON 404 (instead of an HTML error page)
app.use((req, res) => {
    res.status(404).json({ success: false, message: "Route not found." });
});

// Any unhandled error (for example malformed JSON in a request) -> JSON response
app.use((err, req, res, next) => {
    if (err && err.type === "entity.parse.failed") {
        return res.status(400).json({ success: false, message: "Request body is not valid JSON." });
    }
    console.error("Unhandled error:", err && err.message);
    res.status(500).json({ success: false, message: "Something went wrong on the server." });
});

module.exports = app;
