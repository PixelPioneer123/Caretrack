const medicalRecordService = require("../services/medicalRecordService");
const patientService = require("../services/patientService");
const { createPdf } = require("../utils/pdfGenerator");
const { normalizeCurrentMedication, isValidDate, todayInKathmandu } = require("../utils/medicationInput");
const hba1cService = require("../services/hba1cService");

// Check whether the logged-in user can access this patient's records
const authorizePatientAccess = async (req, res) => {
    if (!req.user || req.user.role !== "patient") {
        res.status(403).json({
            success: false,
            message: "Medical records are private and can only be accessed by the owning patient."
        });
        return null;
    }

    const patientId = Number(req.params.patientId);

    // Validate patient ID
    if (!Number.isInteger(patientId) || patientId <= 0) {
        res.status(400).json({
            success: false,
            message: "Invalid patient ID."
        });

        return null;
    }

    // Find active patient
    const patient = await patientService.getPatientById(patientId);

    if (!patient) {
        res.status(404).json({
            success: false,
            message: "Patient not found."
        });

        return null;
    }

    // Medical records are private: only the patient who owns them may access them.
    // Admin accounts manage the system but do not receive clinical-record access.
    if (
        req.user.role !== "patient" ||
        Number(req.user.user_id) !== Number(patient.user_id)
    ) {
        res.status(403).json({
            success: false,
            message: "You are not authorized to access these medical records."
        });

        return null;
    }

    return patientId;
};

// Get glucose readings
const getGlucoseReadings = async (req, res) => {
    try {
        const patientId = await authorizePatientAccess(req, res);

        if (!patientId) return;

        const data = await medicalRecordService.getGlucoseReadings(patientId);

        res.status(200).json({
            success: true,
            count: data.length,
            data
        });

    } catch (error) {
        console.error("Glucose readings error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve glucose readings."
        });
    }
};

// Get blood pressure readings
const getBloodPressureReadings = async (req, res) => {
    try {
        const patientId = await authorizePatientAccess(req, res);

        if (!patientId) return;

        const data = await medicalRecordService.getBloodPressureReadings(patientId);

        res.status(200).json({
            success: true,
            count: data.length,
            data
        });

    } catch (error) {
        console.error("Blood pressure readings error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve blood pressure readings."
        });
    }
};

// Get medication records
const getMedicationRecords = async (req, res) => {
    try {
        const patientId = await authorizePatientAccess(req, res);

        if (!patientId) return;

        const data = await medicalRecordService.getMedicationRecords(patientId);

        res.status(200).json({
            success: true,
            count: data.length,
            data
        });

    } catch (error) {
        console.error("Medication records error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve medication records."
        });
    }
};

// Get medication schedules
const getMedicationSchedules = async (req, res) => {
    try {
        const patientId = await authorizePatientAccess(req, res);

        if (!patientId) return;

        const data = await medicalRecordService.getMedicationSchedules(patientId);

        res.status(200).json({
            success: true,
            count: data.length,
            data
        });

    } catch (error) {
        console.error("Medication schedules error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve medication schedules."
        });
    }
};


// Get patient medication logs
const getMedicationLogs = async (req, res) => {
    try {
        const patientId = await authorizePatientAccess(req, res);

        if (!patientId) return;

        const data = await medicalRecordService.getMedicationLogs(patientId);

        res.status(200).json({
            success: true,
            count: data.length,
            data
        });

    } catch (error) {
        console.error("Medication logs error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve medication logs."
        });
    }
};



// Validate MySQL DATETIME format: YYYY-MM-DD HH:mm:ss
const isValidDateTime = (value) => {
    if (typeof value !== "string") return false;

    const match = value.match(
        /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/
    );

    if (!match) return false;

    const [, year, month, day, hour, minute, second] =
        match.map(Number);

    const date = new Date(
        Date.UTC(year, month - 1, day, hour, minute, second)
    );

    return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day &&
        date.getUTCHours() === hour &&
        date.getUTCMinutes() === minute &&
        date.getUTCSeconds() === second
    );
};

// Add glucose reading
const addGlucoseReading = async (req, res) => {
    try {
        const patientId = await authorizePatientAccess(req, res);

        if (!patientId) return;

        const {
            glucose_level,
            unit,
            reading_type,
            recorded_at,
            notes
        } = req.body;

        const validUnits = ["mg/dL", "mmol/L"];

        const validReadingTypes = [
            "fasting",
            "before_meal",
            "after_meal",
            "random",
            "bedtime"
        ];

        if (
            glucose_level === undefined ||
            glucose_level === null ||
            glucose_level === "" ||
            !Number.isFinite(Number(glucose_level)) ||
            Number(glucose_level) <= 0 ||
            Number(glucose_level) > 9999.99
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid glucose level is required."
            });
        }

        if (!validUnits.includes(unit)) {
            return res.status(400).json({
                success: false,
                message: "Unit must be mg/dL or mmol/L."
            });
        }

        if (!validReadingTypes.includes(reading_type)) {
            return res.status(400).json({
                success: false,
                message: "Invalid glucose reading type."
            });
        }

        if (!isValidDateTime(recorded_at)) {
            return res.status(400).json({
                success: false,
                message: "Recorded date must use YYYY-MM-DD HH:mm:ss format."
            });
        }

        if (
            notes !== undefined &&
            notes !== null &&
            typeof notes !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Notes must be text."
            });
        }

        await medicalRecordService.addGlucoseReading({
            patient_id: patientId,
            glucose_level: Number(glucose_level),
            unit,
            reading_type,
            recorded_at,
            notes
        });

        return res.status(201).json({
            success: true,
            message: "Glucose reading added successfully."
        });

    } catch (error) {
        console.error("Add glucose reading error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to add glucose reading."
        });
    }
};

// Add blood pressure reading
const addBloodPressureReading = async (req, res) => {
    try {
        const patientId = await authorizePatientAccess(req, res);

        if (!patientId) return;

        const {
            systolic_pressure,
            diastolic_pressure,
            pulse_rate,
            recorded_at,
            notes
        } = req.body;

        const isPositiveInteger = (value) =>
            value !== undefined &&
            value !== null &&
            value !== "" &&
            Number.isInteger(Number(value)) &&
            Number(value) > 0 &&
            Number(value) <= 65535;

        if (
            !isPositiveInteger(systolic_pressure) ||
            !isPositiveInteger(diastolic_pressure)
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid positive systolic and diastolic pressure values are required."
            });
        }

        if (Number(systolic_pressure) <= Number(diastolic_pressure)) {
            return res.status(400).json({
                success: false,
                message: "Systolic pressure must be greater than diastolic pressure."
            });
        }

        if (
            pulse_rate !== undefined &&
            pulse_rate !== null &&
            pulse_rate !== "" &&
            !isPositiveInteger(pulse_rate)
        ) {
            return res.status(400).json({
                success: false,
                message: "Pulse rate must be a positive integer."
            });
        }

        if (!isValidDateTime(recorded_at)) {
            return res.status(400).json({
                success: false,
                message: "Recorded date must use YYYY-MM-DD HH:mm:ss format."
            });
        }

        if (
            notes !== undefined &&
            notes !== null &&
            typeof notes !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Notes must be text."
            });
        }

        await medicalRecordService.addBloodPressureReading({
            patient_id: patientId,
            systolic_pressure: Number(systolic_pressure),
            diastolic_pressure: Number(diastolic_pressure),
            pulse_rate:
                pulse_rate === undefined || pulse_rate === null || pulse_rate === ""
                    ? null
                    : Number(pulse_rate),
            recorded_at,
            notes
        });

        return res.status(201).json({
            success: true,
            message: "Blood pressure reading added successfully."
        });

    } catch (error) {
        console.error("Add blood pressure reading error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to add blood pressure reading."
        });
    }
};


// Get health reports
const getHealthReports = async (req, res) => {
    try {
        const patientId = await authorizePatientAccess(req, res);

        if (!patientId) return;

        const reports = await medicalRecordService.getHealthReports(patientId);

        return res.status(200).json({
            success: true,
            count: reports.length,
            data: reports
        });
    } catch (error) {
        console.error("Error fetching health reports:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch health reports."
        });
    }
};


// Get safety alerts
const getSafetyAlerts = async (req, res) => {
    try {
        const patientId = await authorizePatientAccess(req, res);

        if (!patientId) return;

        const alerts = await medicalRecordService.getSafetyAlerts(patientId);

        return res.status(200).json({
            success: true,
            count: alerts.length,
            data: alerts
        });
    } catch (error) {
        console.error("Error fetching safety alerts:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch safety alerts."
        });
    }
};


const checkActiveMedicationInteractions = async (req, res) => {
    try {
        const patientId = await authorizePatientAccess(req, res);

        if (!patientId) return;

        const result = await medicalRecordService.checkActiveMedicationInteractions(patientId);

        return res.status(200).json({
            success: true,
            message: "Medication interaction check completed.",
            data: result
        });
    } catch (error) {
        console.error("Drug interaction check error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to check medication interactions."
        });
    }
};

// Update safety alert status
const updateSafetyAlertStatus = async (req, res) => {
    try {
        if (!req.user || req.user.role !== "patient") {
            return res.status(403).json({
                success: false,
                message: "Only patients may acknowledge their own safety alerts."
            });
        }

        const alertId = Number(req.params.alertId);

        if (!Number.isInteger(alertId) || alertId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid alert ID."
            });
        }

        const alert = await medicalRecordService.getSafetyAlertById(alertId);

        if (!alert) {
            return res.status(404).json({
                success: false,
                message: "Safety alert not found."
            });
        }

        // Safety alerts are private to the patient. Admins cannot view or modify them.
        if (req.user.role !== "patient") {
            return res.status(403).json({
                success: false,
                message: "Only the patient who owns this alert may update it."
            });
        }

        const patient = await patientService.getPatientById(alert.patient_id);

        if (!patient) {
            return res.status(404).json({
                success: false,
                message: "Patient not found."
            });
        }

        if (Number(req.user.user_id) !== Number(patient.user_id)) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to update this alert."
            });
        }

        const { alert_status } = req.body;

        // Patients may acknowledge an alert as read. "Resolved" is a clinical
        // disposition and must not be self-assigned by a patient or administrator.
        if (!["unread", "read"].includes(alert_status)) {
            return res.status(400).json({
                success: false,
                message: "Alert status must be 'unread' or 'read'."
            });
        }

        await medicalRecordService.updateSafetyAlertStatus(
            alertId,
            alert_status
        );

        return res.status(200).json({
            success: true,
            message: "Safety alert status updated successfully."
        });
    } catch (error) {
        console.error("Error updating safety alert:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to update safety alert."
        });
    }
};

// Current date/time in the application's configured Nepal timezone.
const getKathmanduDateTime = (at = new Date()) => {
    const parts = Object.fromEntries(
        new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Kathmandu",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hourCycle: "h23"
        }).formatToParts(at).map(part => [part.type, part.value])
    );

    return {
        date: `${parts.year}-${parts.month}-${parts.day}`,
        time: `${parts.hour}:${parts.minute}:${parts.second}`,
        dateTime: `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`
    };
};

const shiftDate = (dateString, dayOffset) => {
    const [year, month, day] = dateString.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day + dayOffset));
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
};

const timeToSeconds = (timeValue) => {
    const match = String(timeValue).match(/^(\d{2}):(\d{2}):(\d{2})/);
    if (!match) return 0;
    return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
};

// Get today's reminders and derive their display status without inserting
// artificial missed-dose rows into medication_logs.
const getMedicationReminders = async (req, res) => {
    try {
        const patientId = await authorizePatientAccess(req, res);
        if (!patientId) return;

        const now = getKathmanduDateTime();
        const rows = await medicalRecordService.getTodayMedicationReminders(patientId, now.date);
        const currentSeconds = timeToSeconds(now.time);

        // A medicine added today should not show doses whose time had already passed
        // when it was added (they would instantly appear as "missed").
        const applicableRows = rows.filter(row => {
            if (row.dose_status || !row.schedule_created_epoch) return true;
            const created = getKathmanduDateTime(new Date(Number(row.schedule_created_epoch) * 1000));
            return !(created.date === now.date &&
                timeToSeconds(row.scheduled_time) < timeToSeconds(created.time));
        });

        const reminders = applicableRows.map(row => {
            let status;
            if (row.dose_status) {
                status = row.dose_status;
            } else {
                const elapsedSeconds = currentSeconds - timeToSeconds(row.scheduled_time);
                if (elapsedSeconds < 0) status = "upcoming";
                else if (elapsedSeconds <= 30 * 60) status = "due";
                else status = "missed";
            }

            return {
                schedule_id: row.schedule_id,
                medication_record_id: row.medication_record_id,
                medicine_name: row.medicine_name,
                dosage: row.dosage,
                frequency: row.frequency,
                route: row.route,
                scheduled_date: now.date,
                scheduled_time: row.scheduled_time,
                instructions: row.schedule_instructions,
                status,
                actual_taken_at: row.actual_taken_at,
                log_notes: row.log_notes
            };
        });

        return res.status(200).json({
            success: true,
            date: now.date,
            timezone: "Asia/Kathmandu",
            count: reminders.length,
            data: reminders
        });
    } catch (error) {
        console.error("Medication reminders error:", error.message);
        return res.status(500).json({ success: false, message: "Failed to retrieve medication reminders." });
    }
};

// Record a dose as taken or skipped. A missed status is derived by the
// reminder endpoint after the 30-minute grace period and is not user-entered.
const createMedicationDoseLog = async (req, res) => {
    try {
        const patientId = await authorizePatientAccess(req, res);
        if (!patientId) return;

        const scheduleId = Number(req.params.scheduleId);
        if (!Number.isInteger(scheduleId) || scheduleId <= 0) {
            return res.status(400).json({ success: false, message: "Invalid medication schedule ID." });
        }

        const { dose_status, notes } = req.body;
        if (!["taken", "skipped"].includes(dose_status)) {
            return res.status(400).json({ success: false, message: "Dose status must be 'taken' or 'skipped'." });
        }
        if (notes !== undefined && notes !== null && typeof notes !== "string") {
            return res.status(400).json({ success: false, message: "Notes must be text." });
        }
        if (typeof notes === "string" && notes.length > 5000) {
            return res.status(400).json({ success: false, message: "Notes cannot exceed 5000 characters." });
        }

        const schedule = await medicalRecordService.getMedicationScheduleForPatient(scheduleId, patientId, getKathmanduDateTime().date);
        if (!schedule) {
            return res.status(404).json({ success: false, message: "Active medication schedule not found." });
        }

        const now = getKathmanduDateTime();
        const logId = await medicalRecordService.createMedicationLog({
            schedule_id: scheduleId,
            scheduled_date: now.date,
            dose_status,
            actual_taken_at: dose_status === "taken" ? now.dateTime : null,
            notes
        });

        return res.status(201).json({
            success: true,
            message: "Medication dose recorded successfully.",
            log_id: logId,
            scheduled_date: now.date,
            dose_status
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "A dose has already been recorded for this schedule today."
            });
        }
        console.error("Medication dose log error:", error.message);
        return res.status(500).json({ success: false, message: "Failed to record medication dose." });
    }
};

// Weekly (7-day) or monthly (30-day) date-wise health trends.
const getHealthTrends = async (req, res) => {
    try {
        const patientId = await authorizePatientAccess(req, res);
        if (!patientId) return;

        const period = req.query.period || "week";
        if (!["week", "month"].includes(period)) {
            return res.status(400).json({ success: false, message: "Period must be 'week' or 'month'." });
        }

        const endDate = getKathmanduDateTime().date;
        const startDate = shiftDate(endDate, period === "week" ? -6 : -29);
        const data = await medicalRecordService.getHealthTrends(patientId, startDate, endDate);

        return res.status(200).json({
            success: true,
            period,
            start_date: startDate,
            end_date: endDate,
            note: "Glucose readings are summarized separately by unit. These statistics are for tracking and are not a diagnosis.",
            data
        });
    } catch (error) {
        console.error("Health trends error:", error.message);
        return res.status(500).json({ success: false, message: "Failed to generate health trends." });
    }
};

// Generate a downloadable, patient-owned PDF for the previous 30 days.
const downloadHealthReportPdf = async (req, res) => {
    try {
        const patientId = await authorizePatientAccess(req, res);
        if (!patientId) return;

        const patient = await patientService.getPatientById(patientId);
        if (!patient) {
            return res.status(404).json({ success: false, message: "Patient not found." });
        }

        const endDate = getKathmanduDateTime().date;
        const startDate = shiftDate(endDate, -29);
        const report = await medicalRecordService.getPatientReportData(patientId, startDate, endDate);
        const lines = [
            "CHRONIC CARE MANAGEMENT SYSTEM",
            "PATIENT HEALTH SUMMARY REPORT",
            "",
            `Patient: ${patient.full_name}`,
            `Patient ID: ${patient.patient_id}`,
            `Report period: ${startDate} to ${endDate}`,
            `Generated: ${getKathmanduDateTime().dateTime} (Asia/Kathmandu)`,
            "",
            "GLUCOSE READINGS",
            `Total readings: ${report.glucose.length}`
        ];

        if (report.glucose.length) {
            const glucoseGroups = {};
            report.glucose.forEach(item => {
                const unit = item.unit || "Unknown";
                glucoseGroups[unit] ||= [];
                glucoseGroups[unit].push(Number(item.glucose_level));
            });
            Object.entries(glucoseGroups).forEach(([unit, values]) => {
                const average = values.reduce((sum, value) => sum + value, 0) / values.length;
                lines.push(`${unit}: average ${average.toFixed(2)}, minimum ${Math.min(...values)}, maximum ${Math.max(...values)}`);
            });
            lines.push("Recent readings:");
            report.glucose.slice(-15).forEach(item => {
                lines.push(`${item.recorded_at} | ${item.glucose_level} ${item.unit} | ${item.reading_type}`);
            });
        } else lines.push("No glucose readings recorded during this period.");

        // HbA1c laboratory tests (diabetes only). Whole history, not just the last 30 days,
        // because the test is only done every few months.
        const hba1cStatus = await hba1cService.patientHasDiabetes(patientId);
        if (hba1cStatus.diabetes) {
            const hba1cRows = await hba1cService.listRecords(patientId);
            lines.push("", "HBA1C (LABORATORY TESTS)", `Total tests recorded: ${hba1cRows.length}`);
            if (hba1cRows.length) {
                const latest = hba1cRows[0];
                lines.push(`Latest: ${latest.hba1c_value.toFixed(1)}% on ${latest.test_date} (estimated average glucose about ${latest.eag.mgdl} mg/dL / ${latest.eag.mmol} mmol/L)`);
                if (hba1cRows[1]) {
                    const diff = Math.round((latest.hba1c_value - hba1cRows[1].hba1c_value) * 100) / 100;
                    lines.push(`Previous: ${hba1cRows[1].hba1c_value.toFixed(1)}% on ${hba1cRows[1].test_date} (${diff === 0 ? "no change" : `${diff < 0 ? "down" : "up"} ${Math.abs(diff).toFixed(1)} percentage points`})`);
                }
                lines.push("History (most recent first):");
                hba1cRows.slice(0, 8).forEach(item => {
                    lines.push(`${item.test_date} | ${item.hba1c_value.toFixed(1)}%${item.lab_name ? ` | ${item.lab_name}` : ""}`);
                });
                lines.push("Many adults use a general target below 7%, but individual targets differ. Discuss yours with your doctor.");
            } else lines.push("No HbA1c results recorded.");
        }

        lines.push("", "BLOOD PRESSURE READINGS", `Total readings: ${report.bloodPressure.length}`);
        if (report.bloodPressure.length) {
            const systolic = report.bloodPressure.map(item => Number(item.systolic_pressure));
            const diastolic = report.bloodPressure.map(item => Number(item.diastolic_pressure));
            lines.push(`Average: ${ (systolic.reduce((a, b) => a + b, 0) / systolic.length).toFixed(1) } / ${ (diastolic.reduce((a, b) => a + b, 0) / diastolic.length).toFixed(1) }`);
            lines.push(`Systolic range: ${Math.min(...systolic)}-${Math.max(...systolic)}`);
            lines.push(`Diastolic range: ${Math.min(...diastolic)}-${Math.max(...diastolic)}`);
            lines.push("Recent readings:");
            report.bloodPressure.slice(-15).forEach(item => {
                lines.push(`${item.recorded_at} | ${item.systolic_pressure}/${item.diastolic_pressure} mmHg${item.pulse_rate ? ` | Pulse ${item.pulse_rate}` : ""}`);
            });
        } else lines.push("No blood pressure readings recorded during this period.");

        lines.push("", "ACTIVE MEDICATIONS");
        if (report.activeMedications.length) {
            report.activeMedications.forEach(item => {
                lines.push(`${item.medicine_name} | ${item.dosage} | ${item.frequency} | Start: ${item.start_date}${item.end_date ? ` | End: ${item.end_date}` : ""}`);
            });
        } else lines.push("No active medication records.");

        const taken = report.medicationLogs.filter(item => item.dose_status === "taken").length;
        const skipped = report.medicationLogs.filter(item => item.dose_status === "skipped").length;
        const missed = report.medicationLogs.filter(item => item.dose_status === "missed").length;
        lines.push("", "MEDICATION ADHERENCE LOGS", `Recorded doses: ${report.medicationLogs.length}`, `Taken: ${taken}`, `Skipped: ${skipped}`, `Missed: ${missed}`);
        if (report.medicationLogs.length) {
            lines.push("Dose log details:");
            report.medicationLogs.slice(-20).forEach(item => {
                lines.push(`${item.scheduled_date} ${item.scheduled_time} | ${item.medicine_name} ${item.dosage} | ${item.dose_status}`);
            });
        }

        lines.push("", "This report summarizes information recorded in the application. It is not a diagnosis or a substitute for professional medical advice.");
        const pdf = createPdf(lines);
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="chronic-care-report-${patientId}-${endDate}.pdf"`);
        res.setHeader("Content-Length", pdf.length);
        return res.status(200).send(pdf);
    } catch (error) {
        console.error("PDF health report error:", error.message);
        return res.status(500).json({ success: false, message: "Failed to generate PDF health report." });
    }
};


// ---------------------------------------------------------------
// Medication management
// ---------------------------------------------------------------
// List of medicines for the dropdown
const getMedicineCatalog = async (req, res) => {
    try {
        const data = await medicalRecordService.getMedicineCatalog();
        return res.status(200).json({ success: true, count: data.length, data });
    } catch (error) {
        console.error("Medicine catalogue error:", error.message);
        return res.status(500).json({ success: false, message: "Failed to retrieve the medicine list." });
    }
};

// Patient adds a medication (with dose times)
const addMedicationRecord = async (req, res) => {
    try {
        const patientId = await authorizePatientAccess(req, res);
        if (!patientId) return;

        const parsed = normalizeCurrentMedication(req.body || {});
        if (parsed.error) {
            return res.status(400).json({ success: false, message: parsed.error });
        }

        const result = await medicalRecordService.addMedicationRecord({
            patient_id: patientId,
            ...parsed.value
        });

        if (result.error === "NOT_FOUND") return res.status(404).json({ success: false, message: result.message });
        if (result.error === "DUPLICATE") return res.status(409).json({ success: false, message: result.message });

        return res.status(201).json({
            success: true,
            message: `${result.medicine_name} was added to your medications.`,
            data: result
        });
    } catch (error) {
        console.error("Add medication error:", error.message);
        return res.status(500).json({ success: false, message: "Failed to add the medication." });
    }
};

// Patient stops / completes / resumes one of their medications
const updateMedicationRecordStatus = async (req, res) => {
    try {
        const patientId = await authorizePatientAccess(req, res);
        if (!patientId) return;

        const recordId = Number(req.params.recordId);
        if (!Number.isInteger(recordId) || recordId <= 0) {
            return res.status(400).json({ success: false, message: "Invalid medication record ID." });
        }

        const { medication_status } = req.body || {};
        if (!["active", "completed", "discontinued"].includes(medication_status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be 'active', 'completed' or 'discontinued'."
            });
        }

        const updated = await medicalRecordService.updateMedicationRecordStatus(recordId, patientId, medication_status);
        if (!updated) {
            return res.status(404).json({ success: false, message: "Medication record not found." });
        }

        return res.status(200).json({ success: true, message: "Medication updated.", medication_status });
    } catch (error) {
        console.error("Update medication status error:", error.message);
        return res.status(500).json({ success: false, message: "Failed to update the medication." });
    }
};


// ---------------------------------------------------------------
// HbA1c monitoring (patients with diabetes only)
// ---------------------------------------------------------------
const DIABETES_ONLY_MESSAGE = "HbA1c monitoring is available for patients with diabetes. Update your conditions in your profile if this is wrong.";


// Friendly message when the HbA1c table has not been created yet (migration 12 not run)
const hba1cError = (res, error, fallback) => {
    if (error && error.code === "ER_NO_SUCH_TABLE") {
        return res.status(500).json({
            success: false,
            message: "The HbA1c table is missing from your database. Run database/12_hba1c.sql in MySQL, then reload this page."
        });
    }
    return res.status(500).json({ success: false, message: fallback });
};

// Validate the body of an add / update request
const parseHba1cBody = (body = {}) => {
    const value = Number(body.hba1c_value);
    if (body.hba1c_value === "" || body.hba1c_value === null || body.hba1c_value === undefined || !Number.isFinite(value) || value < 3 || value > 20) {
        return { error: "HbA1c must be a number between 3 and 20 (%)." };
    }
    if (!isValidDate(body.test_date)) return { error: "Please enter a valid test date." };
    if (body.test_date > todayInKathmandu()) return { error: "The test date cannot be in the future." };
    if (body.test_date < "1990-01-01") return { error: "The test date is not realistic." };

    const labName = typeof body.lab_name === "string" ? body.lab_name.trim() : "";
    const notes = typeof body.notes === "string" ? body.notes.trim() : "";
    if (labName.length > 150) return { error: "Laboratory name cannot exceed 150 characters." };
    if (notes.length > 2000) return { error: "Notes cannot exceed 2000 characters." };

    let months = null;
    if (body.next_test_months !== undefined && body.next_test_months !== null && body.next_test_months !== "") {
        months = Number(body.next_test_months);
        if (!Number.isInteger(months) || months < 1 || months > 12) {
            return { error: "The time until the next test must be between 1 and 12 months." };
        }
    }

    return {
        value: {
            hba1c_value: Math.round(value * 100) / 100,
            test_date: body.test_date,
            lab_name: labName || null,
            next_test_months: months,
            notes: notes || null
        }
    };
};

// Returns the patient id if the caller may use HbA1c for this patient, otherwise answers the request
const authorizeHba1cAccess = async (req, res) => {
    const patientId = await authorizePatientAccess(req, res);
    if (!patientId) return null;
    const status = await hba1cService.patientHasDiabetes(patientId);
    if (!status.diabetes) {
        res.status(403).json({ success: false, message: DIABETES_ONLY_MESSAGE });
        return null;
    }
    return patientId;
};

const getHba1cOverview = async (req, res) => {
    try {
        const patientId = await authorizeHba1cAccess(req, res);
        if (!patientId) return;
        const data = await hba1cService.getOverview(patientId);
        return res.status(200).json({ success: true, data });
    } catch (error) {
        console.error("HbA1c overview error:", error.message);
        return hba1cError(res, error, "Failed to retrieve HbA1c records.");
    }
};

const addHba1cRecord = async (req, res) => {
    try {
        const patientId = await authorizeHba1cAccess(req, res);
        if (!patientId) return;

        const parsed = parseHba1cBody(req.body);
        if (parsed.error) return res.status(400).json({ success: false, message: parsed.error });

        const result = await hba1cService.addRecord(patientId, parsed.value);
        if (result.error === "DUPLICATE") {
            return res.status(409).json({ success: false, message: "This HbA1c result is already recorded for that date." });
        }
        return res.status(201).json({ success: true, message: "HbA1c result saved.", data: result });
    } catch (error) {
        console.error("Add HbA1c error:", error.message);
        return hba1cError(res, error, "Failed to save the HbA1c result.");
    }
};

const updateHba1cRecord = async (req, res) => {
    try {
        const patientId = await authorizeHba1cAccess(req, res);
        if (!patientId) return;

        const hba1cId = Number(req.params.hba1cId);
        if (!Number.isInteger(hba1cId) || hba1cId <= 0) {
            return res.status(400).json({ success: false, message: "Invalid HbA1c record ID." });
        }
        const parsed = parseHba1cBody(req.body);
        if (parsed.error) return res.status(400).json({ success: false, message: parsed.error });

        const result = await hba1cService.updateRecord(patientId, hba1cId, parsed.value);
        if (result.error === "NOT_FOUND") return res.status(404).json({ success: false, message: "HbA1c record not found." });
        if (result.error === "DUPLICATE") {
            return res.status(409).json({ success: false, message: "This HbA1c result is already recorded for that date." });
        }
        return res.status(200).json({ success: true, message: "HbA1c result updated." });
    } catch (error) {
        console.error("Update HbA1c error:", error.message);
        return hba1cError(res, error, "Failed to update the HbA1c result.");
    }
};

const deleteHba1cRecord = async (req, res) => {
    try {
        const patientId = await authorizeHba1cAccess(req, res);
        if (!patientId) return;

        const hba1cId = Number(req.params.hba1cId);
        if (!Number.isInteger(hba1cId) || hba1cId <= 0) {
            return res.status(400).json({ success: false, message: "Invalid HbA1c record ID." });
        }
        const deleted = await hba1cService.deleteRecord(patientId, hba1cId);
        if (!deleted) return res.status(404).json({ success: false, message: "HbA1c record not found." });
        return res.status(200).json({ success: true, message: "HbA1c result deleted." });
    } catch (error) {
        console.error("Delete HbA1c error:", error.message);
        return hba1cError(res, error, "Failed to delete the HbA1c result.");
    }
};

module.exports = {
    getGlucoseReadings,
    getBloodPressureReadings,
    getMedicationRecords,
    getMedicationSchedules,
    getMedicationLogs,
    addGlucoseReading,
    addBloodPressureReading,
    getHealthReports,
    getSafetyAlerts,
    checkActiveMedicationInteractions,
    updateSafetyAlertStatus,
    getMedicationReminders,
    createMedicationDoseLog,
    getHealthTrends,
    downloadHealthReportPdf,
    getMedicineCatalog,
    addMedicationRecord,
    updateMedicationRecordStatus,
    getHba1cOverview,
    addHba1cRecord,
    updateHba1cRecord,
    deleteHba1cRecord
};

