const express = require("express");
const cors = require("cors");
require("dotenv").config();
const patientRoutes = require("./routes/patientRoutes");
const medicalRecordRoutes = require("./routes/medicalRecordRoutes");
const adminDashboardRoutes = require("./routes/adminDashboardRoutes");

const app = express();


// Middleware
app.use(cors());
app.use(express.json());

//Patient Routes 
app.use("/api/patients", patientRoutes);

//medicalRecord Routes
app.use("/api/medical-records", medicalRecordRoutes);
app.use("/api/admin/dashboard", adminDashboardRoutes);

//tells Express that every URL beginning with /api/patients should be handled by patientRoutes.

// Welcome route
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Chronic Care Management System API is running!"
    });
});

module.exports = app;
