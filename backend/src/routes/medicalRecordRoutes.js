const express = require("express");
const router = express.Router();

const medicalRecordController = require("../controllers/medicalRecordController");

const { authenticateToken } = require("../middleware/authMiddleware");
// Get patient glucose readings
router.get(
    "/patients/:patientId/glucose-readings",
    authenticateToken,
    medicalRecordController.getGlucoseReadings
);

// Get patient blood pressure readings
router.get(
    "/patients/:patientId/blood-pressure-readings",
    authenticateToken,
    medicalRecordController.getBloodPressureReadings
);

// Get patient medication records
router.get(
    "/patients/:patientId/medication-records",
    authenticateToken,
    medicalRecordController.getMedicationRecords
);

// Get patient medication schedules
router.get(
    "/patients/:patientId/medication-schedules",
    authenticateToken,
    medicalRecordController.getMedicationSchedules
);

// Get patient medication logs
router.get(
    "/patients/:patientId/medication-logs",
    authenticateToken,
    medicalRecordController.getMedicationLogs
);


// Add glucose reading
router.post(
    "/patients/:patientId/glucose-readings",
    authenticateToken,
    medicalRecordController.addGlucoseReading
);

// Add blood pressure reading
router.post(
    "/patients/:patientId/blood-pressure-readings",
    authenticateToken,
    medicalRecordController.addBloodPressureReading
);

// GET patient health reports
router.get(
    "/patients/:patientId/health-reports",
    authenticateToken,
    medicalRecordController.getHealthReports
);

// GET patient safety alerts
router.get(
    "/patients/:patientId/safety-alerts",
    authenticateToken,
    medicalRecordController.getSafetyAlerts
);
// Check active medication interactions
router.post(
    "/patients/:patientId/check-drug-interactions",
    authenticateToken,
    medicalRecordController.checkActiveMedicationInteractions
);

// PATCH update safety alert status
router.patch(
    "/safety-alerts/:alertId/status",
    authenticateToken,
    medicalRecordController.updateSafetyAlertStatus
);
// Today's medication reminders (patient-owned)
router.get(
    "/patients/:patientId/medication-reminders",
    authenticateToken,
    medicalRecordController.getMedicationReminders
);

// Record a dose as taken or skipped
router.post(
    "/patients/:patientId/medication-schedules/:scheduleId/log",
    authenticateToken,
    medicalRecordController.createMedicationDoseLog
);

// Weekly/monthly health trends
router.get(
    "/patients/:patientId/health-trends",
    authenticateToken,
    medicalRecordController.getHealthTrends
);

// Download the patient's last-30-day PDF health summary
router.get(
    "/patients/:patientId/health-report.pdf",
    authenticateToken,
    medicalRecordController.downloadHealthReportPdf
);

// Medicine catalogue (for the "Add medication" form)
router.get(
    "/medicines",
    authenticateToken,
    medicalRecordController.getMedicineCatalog
);

// Patient adds a medication
router.post(
    "/patients/:patientId/medication-records",
    authenticateToken,
    medicalRecordController.addMedicationRecord
);

// Patient stops / completes / resumes a medication
router.patch(
    "/patients/:patientId/medication-records/:recordId/status",
    authenticateToken,
    medicalRecordController.updateMedicationRecordStatus
);

// HbA1c monitoring (patients with diabetes)
router.get(
    "/patients/:patientId/hba1c",
    authenticateToken,
    medicalRecordController.getHba1cOverview
);
router.post(
    "/patients/:patientId/hba1c",
    authenticateToken,
    medicalRecordController.addHba1cRecord
);
router.put(
    "/patients/:patientId/hba1c/:hba1cId",
    authenticateToken,
    medicalRecordController.updateHba1cRecord
);
router.delete(
    "/patients/:patientId/hba1c/:hba1cId",
    authenticateToken,
    medicalRecordController.deleteHba1cRecord
);

module.exports = router;
