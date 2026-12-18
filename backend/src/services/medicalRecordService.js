
const pool = require("../config/db");

// Get patient glucose readings
const getGlucoseReadings = async (patientId) => {
    const [resultSets] = await pool.query(
        "CALL GetPatientGlucoseHistory(?)",
        [patientId]
    );

    return resultSets[0] || [];
};

// Get patient blood pressure readings
const getBloodPressureReadings = async (patientId) => {
    const [resultSets] = await pool.query(
        "CALL GetPatientBloodPressureHistory(?)",
        [patientId]
    );

    return resultSets[0] || [];
};

// Get patient medication records
const getMedicationRecords = async (patientId) => {
    const [resultSets] = await pool.query(
        "CALL GetPatientMedicationRecords(?)",
        [patientId]
    );

    return resultSets[0] || [];
};


// Get patient medication schedules
const getMedicationSchedules = async (patientId) => {
    const [resultSets] = await pool.query(
        "CALL GetPatientMedicationSchedules(?)",
        [patientId]
    );

    return resultSets[0] || [];
};



// Get patient medication logs
const getMedicationLogs = async (patientId) => {
    const [rows] = await pool.query(`
        SELECT
            ml.*,
            ms.scheduled_time,
            mr.medication_record_id,
            mr.dosage,
            mr.frequency,
            m.medicine_name
        FROM medication_logs ml
        INNER JOIN medication_schedules ms
            ON ml.schedule_id = ms.schedule_id
        INNER JOIN medication_records mr
            ON ms.medication_record_id = mr.medication_record_id
        INNER JOIN medicines m
            ON mr.medicine_id = m.medicine_id
        WHERE mr.patient_id = ?
        ORDER BY
            ml.scheduled_date DESC,
            ms.scheduled_time ASC
    `, [patientId]);

    return rows;
};


// Add a new glucose reading
const addGlucoseReading = async (readingData) => {
    const {
        patient_id,
        glucose_level,
        unit,
        reading_type,
        recorded_at,
        notes
    } = readingData;

    await pool.query(
        "CALL AddGlucoseReading(?, ?, ?, ?, ?, ?)",
        [
            patient_id,
            glucose_level,
            unit,
            reading_type,
            recorded_at,
            notes || null
        ]
    );

    return true;
};

// Add a new blood pressure reading
const addBloodPressureReading = async (readingData) => {
    const {
        patient_id,
        systolic_pressure,
        diastolic_pressure,
        pulse_rate,
        recorded_at,
        notes
    } = readingData;

    await pool.query(
        "CALL AddBloodPressureReading(?, ?, ?, ?, ?, ?)",
        [
            patient_id,
            systolic_pressure,
            diastolic_pressure,
            pulse_rate ?? null,
            recorded_at,
            notes || null
        ]
    );

    return true;
};


// Get health reports for a patient
const getHealthReports = async (patientId) => {
    const [rows] = await pool.query(
        `SELECT
            report_id,
            patient_id,
            report_type,
            report_title,
            report_description,
            start_date,
            end_date,
            generated_at
         FROM health_reports
         WHERE patient_id = ?
         ORDER BY generated_at DESC`,
        [patientId]
    );

    return rows;
};

// Get safety alerts for a patient
const getSafetyAlerts = async (patientId) => {
    const [rows] = await pool.query(
        `SELECT
            alert_id,
            patient_id,
            interaction_id,
            alert_type,
            severity,
            alert_message,
            alert_status,
            created_at,
            resolved_at
         FROM safety_alerts
         WHERE patient_id = ?
         ORDER BY created_at DESC`,
        [patientId]
    );

    return rows;
};


// Check all active medications for possible drug interactions
const checkActiveMedicationInteractions = async (patientId) => {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        // 1. Find all active medicines currently taken by the patient
        const [medicines] = await connection.query(`
            SELECT DISTINCT mr.medicine_id, m.medicine_name
            FROM medication_records mr
            INNER JOIN medicines m ON mr.medicine_id = m.medicine_id
            WHERE mr.patient_id = ?
              AND mr.medication_status = 'active'
              AND mr.start_date <= CURDATE()
              AND (mr.end_date IS NULL OR mr.end_date >= CURDATE())
            ORDER BY mr.medicine_id
        `, [patientId]);

        // 2. Compare every medicine pair against the interaction database
        const [interactions] = await connection.query(`
            SELECT
                di.interaction_id,
                di.severity,
                di.description,
                di.recommendation,
                di.source,
                di.reviewed_by,
                m1.medicine_name AS medicine_1,
                m2.medicine_name AS medicine_2
            FROM drug_interactions di
            INNER JOIN medicines m1 ON di.medicine_id_1 = m1.medicine_id
            INNER JOIN medicines m2 ON di.medicine_id_2 = m2.medicine_id
            WHERE di.medicine_id_1 IN (
                SELECT medicine_id
                FROM medication_records
                WHERE patient_id = ?
                  AND medication_status = 'active'
                  AND start_date <= CURDATE()
                  AND (end_date IS NULL OR end_date >= CURDATE())
            )
            AND di.medicine_id_2 IN (
                SELECT medicine_id
                FROM medication_records
                WHERE patient_id = ?
                  AND medication_status = 'active'
                  AND start_date <= CURDATE()
                  AND (end_date IS NULL OR end_date >= CURDATE())
            )
            ORDER BY di.interaction_id
        `, [patientId, patientId]);

        // 3. Avoid creating duplicate alerts for the same patient and interaction
        let newAlerts = 0;

        for (const item of interactions) {
            const [existing] = await connection.query(`
                SELECT alert_id
                FROM safety_alerts
                WHERE patient_id = ?
                  AND interaction_id = ?
                  AND alert_type = 'drug_interaction'
                LIMIT 1
            `, [patientId, item.interaction_id]);

            if (existing.length === 0) {
                const message =
                    `Possible interaction between ${item.medicine_1} and ${item.medicine_2}: ${item.description}` +
                    (item.recommendation ? ` ${item.recommendation}` : "");

                await connection.query(`
                    INSERT INTO safety_alerts
                    (patient_id, interaction_id, alert_type, severity, alert_message)
                    VALUES (?, ?, 'drug_interaction', ?, ?)
                `, [
                    patientId,
                    item.interaction_id,
                    SEVERITY_TO_ALERT[item.severity] || "moderate",
                    message
                ]);

                newAlerts++;
            }
        }

        await connection.commit();

        return {
            active_medicines: medicines.length,
            interactions_found: interactions.length,
            new_alerts_created: newAlerts,
            interactions: interactions.map(item => ({
                interaction_id: item.interaction_id,
                medicine_1: item.medicine_1,
                medicine_2: item.medicine_2,
                severity: item.severity,
                description: item.description,
                recommendation: item.recommendation,
                source: item.source,
                reviewed_by: item.reviewed_by
            }))
        };

    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

// Find a safety alert by ID
const getSafetyAlertById = async (alertId) => {
    const [rows] = await pool.query(
        `SELECT alert_id, patient_id, alert_status
         FROM safety_alerts
         WHERE alert_id = ?`,
        [alertId]
    );

    return rows[0] || null;
};

// Create a safety alert
const createSafetyAlert = async (alertData) => {
    const {
        patient_id,
        interaction_id,
        alert_type,
        severity,
        alert_message
    } = alertData;

    const [result] = await pool.query(
        `INSERT INTO safety_alerts (
            patient_id,
            interaction_id,
            alert_type,
            severity,
            alert_message
        )
        VALUES (?, ?, ?, ?, ?)`,
        [
            patient_id,
            interaction_id ?? null,
            alert_type,
            severity,
            alert_message
        ]
    );

    return result.insertId;
};

// Update safety alert status
const updateSafetyAlertStatus = async (alertId, status) => {
    await pool.query(
        `UPDATE safety_alerts
         SET
            alert_status = ?,
            resolved_at = CASE
                WHEN ? = 'resolved' THEN CURRENT_TIMESTAMP
                ELSE NULL
            END
         WHERE alert_id = ?`,
        [status, status, alertId]
    );

    return true;
};


// Get today's active medication schedules and any dose log for the patient.
const getTodayMedicationReminders = async (patientId, scheduledDate) => {
    const [rows] = await pool.query(`
        SELECT
            ms.schedule_id,
            ms.scheduled_time,
            ms.instructions AS schedule_instructions,
            UNIX_TIMESTAMP(ms.created_at) AS schedule_created_epoch,
            mr.medication_record_id,
            mr.dosage,
            mr.frequency,
            mr.route,
            mr.start_date,
            mr.end_date,
            m.medicine_name,
            ml.log_id,
            ml.dose_status,
            ml.actual_taken_at,
            ml.notes AS log_notes
        FROM medication_schedules ms
        INNER JOIN medication_records mr
            ON ms.medication_record_id = mr.medication_record_id
        INNER JOIN medicines m
            ON mr.medicine_id = m.medicine_id
        LEFT JOIN medication_logs ml
            ON ml.schedule_id = ms.schedule_id
            AND ml.scheduled_date = ?
        WHERE mr.patient_id = ?
            AND mr.medication_status = 'active'
            AND ms.is_active = 1
            AND mr.start_date <= ?
            AND (mr.end_date IS NULL OR mr.end_date >= ?)
        ORDER BY ms.scheduled_time ASC
    `, [scheduledDate, patientId, scheduledDate, scheduledDate]);
    return rows;
};

// Confirm that a schedule belongs to the requested patient.
const getMedicationScheduleForPatient = async (scheduleId, patientId, scheduledDate) => {
    const [rows] = await pool.query(`
        SELECT ms.schedule_id, ms.medication_record_id
        FROM medication_schedules ms
        INNER JOIN medication_records mr
            ON ms.medication_record_id = mr.medication_record_id
        WHERE ms.schedule_id = ?
            AND mr.patient_id = ?
            AND ms.is_active = 1
            AND mr.medication_status = 'active'
            AND mr.start_date <= ?
            AND (mr.end_date IS NULL OR mr.end_date >= ?)
    `, [scheduleId, patientId, scheduledDate, scheduledDate]);
    return rows[0] || null;
};

// Record a patient's taken or skipped dose. The unique schedule/date key
// prevents a second log for the same scheduled dose on the same day.
const createMedicationLog = async (logData) => {
    const { schedule_id, scheduled_date, dose_status, actual_taken_at, notes } = logData;
    const [result] = await pool.query(`
        INSERT INTO medication_logs
            (schedule_id, scheduled_date, dose_status, actual_taken_at, notes)
        VALUES (?, ?, ?, ?, ?)
    `, [schedule_id, scheduled_date, dose_status, actual_taken_at, notes || null]);
    return result.insertId;
};

// Return daily aggregates for the selected trend window. Glucose units are
// grouped separately and must never be averaged together.
const getHealthTrends = async (patientId, startDate, endDate) => {
    const [glucoseDaily] = await pool.query(`
        SELECT DATE(recorded_at) AS reading_date, unit,
            COUNT(*) AS reading_count,
            ROUND(AVG(glucose_level), 2) AS average_value,
            MIN(glucose_level) AS minimum_value,
            MAX(glucose_level) AS maximum_value
        FROM glucose_readings
        WHERE patient_id = ? AND DATE(recorded_at) BETWEEN ? AND ?
        GROUP BY DATE(recorded_at), unit
        ORDER BY reading_date ASC, unit ASC
    `, [patientId, startDate, endDate]);

    const [glucoseSummary] = await pool.query(`
        SELECT unit, COUNT(*) AS reading_count,
            ROUND(AVG(glucose_level), 2) AS average_value,
            MIN(glucose_level) AS minimum_value,
            MAX(glucose_level) AS maximum_value
        FROM glucose_readings
        WHERE patient_id = ? AND DATE(recorded_at) BETWEEN ? AND ?
        GROUP BY unit ORDER BY unit
    `, [patientId, startDate, endDate]);

    const [bloodPressureDaily] = await pool.query(`
        SELECT DATE(recorded_at) AS reading_date,
            COUNT(*) AS reading_count,
            ROUND(AVG(systolic_pressure), 1) AS average_systolic,
            ROUND(AVG(diastolic_pressure), 1) AS average_diastolic,
            MIN(systolic_pressure) AS minimum_systolic,
            MAX(systolic_pressure) AS maximum_systolic,
            MIN(diastolic_pressure) AS minimum_diastolic,
            MAX(diastolic_pressure) AS maximum_diastolic
        FROM blood_pressure_readings
        WHERE patient_id = ? AND DATE(recorded_at) BETWEEN ? AND ?
        GROUP BY DATE(recorded_at)
        ORDER BY reading_date ASC
    `, [patientId, startDate, endDate]);

    const [bloodPressureSummary] = await pool.query(`
        SELECT COUNT(*) AS reading_count,
            ROUND(AVG(systolic_pressure), 1) AS average_systolic,
            ROUND(AVG(diastolic_pressure), 1) AS average_diastolic,
            MIN(systolic_pressure) AS minimum_systolic,
            MAX(systolic_pressure) AS maximum_systolic,
            MIN(diastolic_pressure) AS minimum_diastolic,
            MAX(diastolic_pressure) AS maximum_diastolic
        FROM blood_pressure_readings
        WHERE patient_id = ? AND DATE(recorded_at) BETWEEN ? AND ?
    `, [patientId, startDate, endDate]);

    return {
        glucose: { daily: glucoseDaily, summary: glucoseSummary },
        blood_pressure: {
            daily: bloodPressureDaily,
            summary: bloodPressureSummary[0] || { reading_count: 0 }
        }
    };
};


// Collect patient-owned data for an on-demand PDF summary.
const getPatientReportData = async (patientId, startDate, endDate) => {
    const [glucose] = await pool.query(`
        SELECT glucose_level, unit, reading_type, recorded_at
        FROM glucose_readings
        WHERE patient_id = ? AND DATE(recorded_at) BETWEEN ? AND ?
        ORDER BY recorded_at ASC
    `, [patientId, startDate, endDate]);

    const [bloodPressure] = await pool.query(`
        SELECT systolic_pressure, diastolic_pressure, pulse_rate, recorded_at
        FROM blood_pressure_readings
        WHERE patient_id = ? AND DATE(recorded_at) BETWEEN ? AND ?
        ORDER BY recorded_at ASC
    `, [patientId, startDate, endDate]);

    const [medicationLogs] = await pool.query(`
        SELECT ml.scheduled_date, ml.dose_status, ml.actual_taken_at,
            m.medicine_name, mr.dosage, ms.scheduled_time
        FROM medication_logs ml
        INNER JOIN medication_schedules ms ON ml.schedule_id = ms.schedule_id
        INNER JOIN medication_records mr ON ms.medication_record_id = mr.medication_record_id
        INNER JOIN medicines m ON mr.medicine_id = m.medicine_id
        WHERE mr.patient_id = ? AND ml.scheduled_date BETWEEN ? AND ?
        ORDER BY ml.scheduled_date ASC, ms.scheduled_time ASC
    `, [patientId, startDate, endDate]);

    const [activeMedications] = await pool.query(`
        SELECT m.medicine_name, mr.dosage, mr.frequency, mr.start_date, mr.end_date
        FROM medication_records mr
        INNER JOIN medicines m ON mr.medicine_id = m.medicine_id
        WHERE mr.patient_id = ? AND mr.medication_status = 'active'
            AND mr.start_date <= ? AND (mr.end_date IS NULL OR mr.end_date >= ?)
        ORDER BY m.medicine_name ASC
    `, [patientId, endDate, endDate]);

    return { glucose, bloodPressure, medicationLogs, activeMedications };
};


// ---------------------------------------------------------------
// Medication management (patient adds / stops their own medicines)
// ---------------------------------------------------------------

// Medicine catalogue shown in the "Add medication" dropdown
const getMedicineCatalog = async () => {
    const [rows] = await pool.query(`
        SELECT medicine_id, medicine_name, generic_name, brand_name, medicine_type
        FROM medicines
        ORDER BY medicine_type ASC, medicine_name ASC
    `);
    return rows;
};

const SEVERITY_TO_ALERT = { minor: "low", moderate: "moderate", major: "high", contraindicated: "critical" };

// Create a medication record, its dose times and any drug-interaction alerts
// in one transaction.
const addMedicationRecord = async (data) => {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        // 1. Resolve the medicine (catalogue id, or find/create by name)
        let medicineId = data.medicine_id;
        let medicineName;

        if (medicineId) {
            const [found] = await connection.query(
                "SELECT medicine_id, medicine_name FROM medicines WHERE medicine_id = ?",
                [medicineId]
            );
            if (found.length === 0) {
                await connection.rollback();
                return { error: "NOT_FOUND", message: "The selected medicine does not exist." };
            }
            medicineName = found[0].medicine_name;
        } else {
            const [found] = await connection.query(
                "SELECT medicine_id, medicine_name FROM medicines WHERE LOWER(medicine_name) = LOWER(?) LIMIT 1",
                [data.medicine_name]
            );
            if (found.length > 0) {
                medicineId = found[0].medicine_id;
                medicineName = found[0].medicine_name;
            } else {
                const [created] = await connection.query(
                    `INSERT INTO medicines (medicine_name, generic_name, medicine_type, description)
                     VALUES (?, ?, 'Other', 'Added by a patient.')`,
                    [data.medicine_name, data.medicine_name]
                );
                medicineId = created.insertId;
                medicineName = data.medicine_name;
            }
        }

        const isActive = (data.medication_status || "active") === "active";

        // 2. Do not allow the same medicine twice while it is still active
        const [duplicate] = isActive ? await connection.query(
            `SELECT medication_record_id FROM medication_records
             WHERE patient_id = ? AND medicine_id = ? AND medication_status = 'active' LIMIT 1`,
            [data.patient_id, medicineId]
        ) : [[]];
        if (duplicate.length > 0) {
            await connection.rollback();
            return {
                error: "DUPLICATE",
                message: `${medicineName} is already in your active medications. Stop the old record first if the dose has changed.`
            };
        }

        // 3. Medication record
        const [record] = await connection.query(
            `INSERT INTO medication_records
                (patient_id, medicine_id, dosage, frequency, route, start_date, end_date, prescribed_by, instructions, medication_status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                data.patient_id,
                medicineId,
                data.dosage,
                data.frequency,
                data.route || null,
                data.start_date,
                data.end_date || null,
                data.prescribed_by || null,
                data.instructions || null,
                isActive ? "active" : data.medication_status
            ]
        );
        const recordId = record.insertId;

        // 4. One schedule row per dose time
        for (const time of data.times) {
            await connection.query(
                "INSERT INTO medication_schedules (medication_record_id, scheduled_time) VALUES (?, ?)",
                [recordId, `${time}:00`]
            );
        }

        // 5. Drug-interaction check against the patient's other active medicines
        const [interactions] = !isActive ? [[]] : await connection.query(
            `SELECT di.interaction_id, di.severity, di.description, di.recommendation,
                    m1.medicine_name AS name_1, m2.medicine_name AS name_2
             FROM drug_interactions di
             INNER JOIN medicines m1 ON di.medicine_id_1 = m1.medicine_id
             INNER JOIN medicines m2 ON di.medicine_id_2 = m2.medicine_id
             WHERE (di.medicine_id_1 = ? AND di.medicine_id_2 IN (
                        SELECT medicine_id FROM medication_records
                        WHERE patient_id = ? AND medication_status = 'active' AND medication_record_id <> ?))
                OR (di.medicine_id_2 = ? AND di.medicine_id_1 IN (
                        SELECT medicine_id FROM medication_records
                        WHERE patient_id = ? AND medication_status = 'active' AND medication_record_id <> ?))`,
            [medicineId, data.patient_id, recordId, medicineId, data.patient_id, recordId]
        );

        for (const item of interactions) {
            const message =
                `Possible interaction between ${item.name_1} and ${item.name_2}: ${item.description}` +
                (item.recommendation ? ` ${item.recommendation}` : "");

            await connection.query(
                `INSERT INTO safety_alerts (patient_id, interaction_id, alert_type, severity, alert_message)
                 VALUES (?, ?, 'drug_interaction', ?, ?)`,
                [data.patient_id, item.interaction_id, SEVERITY_TO_ALERT[item.severity] || "moderate", message]
            );
        }

        await connection.commit();

        return {
            medication_record_id: recordId,
            medicine_name: medicineName,
            schedules_created: data.times.length,
            interaction_alerts: interactions.length
        };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

// Stop / complete / resume a medication record that belongs to the patient.
const updateMedicationRecordStatus = async (recordId, patientId, status) => {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const [result] = await connection.query(
            `UPDATE medication_records SET medication_status = ?
             WHERE medication_record_id = ? AND patient_id = ?`,
            [status, recordId, patientId]
        );

        if (result.affectedRows === 0) {
            await connection.rollback();
            return false;
        }

        // The database trigger switches schedules OFF when a medicine is stopped;
        // when a medicine is resumed we switch them back ON.
        if (status === "active") {
            await connection.query(
                "UPDATE medication_schedules SET is_active = 1 WHERE medication_record_id = ?",
                [recordId]
            );
        }

        await connection.commit();
        return true;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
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
    getSafetyAlertById,
    createSafetyAlert,
    updateSafetyAlertStatus,
    getTodayMedicationReminders,
    getMedicationScheduleForPatient,
    createMedicationLog,
    getHealthTrends,
    getPatientReportData,
    getMedicineCatalog,
    addMedicationRecord,
    updateMedicationRecordStatus
};
