const medicalRecordService = require("../services/medicalRecordService");
const patientService = require("../services/patientService");
const { createPdf } = require("../utils/pdfGenerator");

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
const getKathmanduDateTime = () => {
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
        }).formatToParts(new Date()).map(part => [part.type, part.value])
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

        const reminders = rows.map(row => {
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
const isValidDate = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const d = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
};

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

        const body = req.body || {};
        const fail = (message) => res.status(400).json({ success: false, message });
        const text = (v) => (typeof v === "string" ? v.trim() : "");

        const medicineId = body.medicine_id ? Number(body.medicine_id) : null;
        const medicineName = text(body.medicine_name);
        const dosage = text(body.dosage);
        const frequency = text(body.frequency);
        const route = text(body.route);
        const prescribedBy = text(body.prescribed_by);
        const instructions = text(body.instructions);

        if (medicineId !== null && (!Number.isInteger(medicineId) || medicineId <= 0)) {
            return fail("Invalid medicine selected.");
        }
        if (!medicineId && (medicineName.length < 2 || medicineName.length > 150)) {
            return fail("Please choose a medicine or type its name (2-150 characters).");
        }
        if (!dosage || dosage.length > 100) return fail("Dosage is required (for example, 500 mg).");
        if (!frequency || frequency.length > 100) return fail("Frequency is required.");
        if (route.length > 50) return fail("Route cannot exceed 50 characters.");
        if (prescribedBy.length > 150) return fail("'Prescribed by' cannot exceed 150 characters.");
        if (instructions.length > 5000) return fail("Instructions cannot exceed 5000 characters.");

        if (!isValidDate(body.start_date)) return fail("A valid start date is required.");
        if (body.end_date && !isValidDate(body.end_date)) return fail("End date is not valid.");
        if (body.end_date && body.end_date < body.start_date) {
            return fail("End date cannot be before the start date.");
        }

        // Dose times as HH:MM (24-hour). "As needed" medicines may have none.
        const times = [...new Set(Array.isArray(body.times) ? body.times : [])];
        if (times.length > 8 || !times.every((t) => typeof t === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(t))) {
            return fail("Dose times must be valid times (HH:MM), up to 8 per medicine.");
        }
        if (times.length === 0 && frequency.toLowerCase() !== "as needed") {
            return fail("Please add at least one dose time.");
        }

        const result = await medicalRecordService.addMedicationRecord({
            patient_id: patientId,
            medicine_id: medicineId,
            medicine_name: medicineName,
            dosage,
            frequency,
            route,
            start_date: body.start_date,
            end_date: body.end_date || null,
            prescribed_by: prescribedBy,
            instructions,
            times: times.sort()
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
    updateSafetyAlertStatus,
    getMedicationReminders,
    createMedicationDoseLog,
    getHealthTrends,
    downloadHealthReportPdf,
    getMedicineCatalog,
    addMedicationRecord,
    updateMedicationRecordStatus
};

