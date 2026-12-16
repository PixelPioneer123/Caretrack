const pool = require("../config/db");
const patientService = require("./patientService");
const medicalRecordService = require("./medicalRecordService");

// Options the questionnaire offers (validated on the server too)
const COMPLICATIONS = ["eye_problems", "nerve_damage", "kidney_disease", "foot_problems", "heart_disease", "stroke"];
const FAMILY_HISTORY = ["diabetes", "hypertension", "heart_disease", "stroke", "kidney_disease"];

const getKathmanduNow = () => {
    const parts = Object.fromEntries(
        new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Kathmandu",
            year: "numeric", month: "2-digit", day: "2-digit",
            hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
        }).formatToParts(new Date()).map((p) => [p.type, p.value])
    );
    return {
        date: `${parts.year}-${parts.month}-${parts.day}`,
        dateTime: `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`
    };
};

const parseJson = (value) => {
    if (value === null || value === undefined) return null;
    if (typeof value === "object") return value;
    try { return JSON.parse(value); } catch { return null; }
};

// ---------------------------------------------------------------
// Read
// ---------------------------------------------------------------
const getHealthProfile = async (patientId) => {
    const conditions = await patientService.getPatientConditions(patientId);

    const [rows] = await pool.query(
        `SELECT other_conditions, allergies, previous_hospitalizations, previous_complications,
                family_history, additional_notes, onboarding_completed,
                DATE_FORMAT(last_checkup_date, '%Y-%m-%d') AS last_checkup_date
         FROM patient_medical_history WHERE patient_id = ?`,
        [patientId]
    );
    const h = rows[0];

    const [meds] = await pool.query(
        "SELECT COUNT(*) AS total FROM medication_records WHERE patient_id = ? AND medication_status = 'active'",
        [patientId]
    );

    return {
        onboarding_completed: Boolean(h && h.onboarding_completed),
        conditions,
        history: {
            last_checkup_date: h ? h.last_checkup_date : null,
            other_conditions: h ? h.other_conditions || "" : "",
            allergies: h ? h.allergies || "" : "",
            previous_hospitalizations: h ? h.previous_hospitalizations || "" : "",
            previous_complications: (h && parseJson(h.previous_complications)) || { selected: [], other: "" },
            family_history: (h && parseJson(h.family_history)) || { selected: [], other: "" },
            additional_notes: h ? h.additional_notes || "" : ""
        },
        active_medications: meds[0].total
    };
};

// ---------------------------------------------------------------
// Validation helpers (return an error string, or null)
// ---------------------------------------------------------------
const textField = (value, label, max = 2000) => {
    if (value === undefined || value === null) return { value: null };
    if (typeof value !== "string") return { error: `${label} must be text.` };
    const trimmed = value.trim();
    if (trimmed.length > max) return { error: `${label} cannot exceed ${max} characters.` };
    return { value: trimmed || null };
};

const checklistField = (value, allowed, label) => {
    if (value === undefined || value === null) return { value: { selected: [], other: "" } };
    const selected = Array.isArray(value.selected) ? [...new Set(value.selected)] : [];
    if (!selected.every((x) => allowed.includes(x))) return { error: `${label} contains an unknown option.` };
    const other = typeof value.other === "string" ? value.other.trim() : "";
    if (other.length > 500) return { error: `${label} (other) cannot exceed 500 characters.` };
    return { value: { selected, other } };
};

const numberInRange = (value, min, max) => {
    if (value === undefined || value === null || value === "") return { value: null };
    const n = Number(value);
    if (!Number.isFinite(n) || n < min || n > max) return { error: true };
    return { value: n };
};

// Validate + clean the whole questionnaire payload
const validatePayload = (body) => {
    const today = patientService.todayInKathmandu();

    // Conditions
    const conditionError = patientService.validateConditions(body.conditions);
    if (conditionError) return { error: conditionError };

    // Last checkup
    let lastCheckup = body.last_checkup_date || null;
    if (lastCheckup) {
        if (!patientService.isValidDateString(lastCheckup)) return { error: "The last checkup date is not valid." };
        if (lastCheckup > today) return { error: "The last checkup date cannot be in the future." };
    }

    // Free-text fields
    const other = textField(body.other_conditions, "Other medical conditions");
    const allergies = textField(body.allergies, "Allergies");
    const hosp = textField(body.previous_hospitalizations, "Previous hospitalizations");
    const notes = textField(body.additional_notes, "Additional notes", 5000);
    for (const f of [other, allergies, hosp, notes]) if (f.error) return { error: f.error };

    const complications = checklistField(body.previous_complications, COMPLICATIONS, "Complications");
    const family = checklistField(body.family_history, FAMILY_HISTORY, "Family history");
    if (complications.error) return { error: complications.error };
    if (family.error) return { error: family.error };

    // Previous readings (optional)
    const r = body.readings || {};
    const unit = r.glucose_unit === "mmol/L" ? "mmol/L" : "mg/dL";
    const [gMin, gMax] = unit === "mg/dL" ? [20, 800] : [1, 45];
    const fasting = numberInRange(r.fasting_glucose, gMin, gMax);
    const postMeal = numberInRange(r.postmeal_glucose, gMin, gMax);
    if (fasting.error || postMeal.error) return { error: `Glucose values must be between ${gMin} and ${gMax} ${unit}.` };

    const systolic = numberInRange(r.systolic, 50, 300);
    const diastolic = numberInRange(r.diastolic, 30, 200);
    if (systolic.error || diastolic.error) return { error: "Blood pressure values are not realistic. Please check them." };
    if ((systolic.value === null) !== (diastolic.value === null)) {
        return { error: "Enter both the upper (systolic) and lower (diastolic) blood pressure numbers, or leave both empty." };
    }
    if (systolic.value !== null && systolic.value <= diastolic.value) {
        return { error: "The upper blood pressure number must be higher than the lower one." };
    }

    const hba1c = numberInRange(r.hba1c_value, 3, 20);
    if (hba1c.error) return { error: "HbA1c must be a number between 3 and 20 (%)." };
    let hba1cDate = r.hba1c_date || null;
    if (hba1cDate) {
        if (!patientService.isValidDateString(hba1cDate)) return { error: "The HbA1c test date is not valid." };
        if (hba1cDate > today) return { error: "The HbA1c test date cannot be in the future." };
    }

    let measuredOn = r.measured_on || null;
    if (measuredOn) {
        if (!patientService.isValidDateString(measuredOn)) return { error: "The date of the previous readings is not valid." };
        if (measuredOn > today) return { error: "The date of the previous readings cannot be in the future." };
    }

    return {
        value: {
            conditions: patientService.normalizeConditions(body.conditions),
            history: {
                last_checkup_date: lastCheckup,
                other_conditions: other.value,
                allergies: allergies.value,
                previous_hospitalizations: hosp.value,
                previous_complications: complications.value,
                family_history: family.value,
                additional_notes: notes.value
            },
            readings: {
                unit,
                fasting: fasting.value,
                postMeal: postMeal.value,
                systolic: systolic.value,
                diastolic: diastolic.value,
                measured_on: measuredOn,
                hba1c: hba1c.value === null ? null : Math.round(hba1c.value * 100) / 100,
                hba1c_date: hba1cDate
            }
        }
    };
};

// ---------------------------------------------------------------
// Save
// ---------------------------------------------------------------
// `medications` = { current: [...normalized], previous: [...normalized] }
const saveHealthProfile = async (patientId, data, medications) => {
    // Previous readings and medicines are only accepted the FIRST time the questionnaire
    // is completed, so re-editing the profile later cannot create duplicates.
    const [existing] = await pool.query(
        "SELECT onboarding_completed FROM patient_medical_history WHERE patient_id = ?",
        [patientId]
    );
    const alreadyCompleted = Boolean(existing[0] && existing[0].onboarding_completed);

    const connection = await pool.getConnection();
    let readingsSaved = 0;

    try {
        await connection.beginTransaction();

        await patientService.saveConditions(connection, patientId, data.conditions);

        const h = data.history;
        await connection.query(
            `INSERT INTO patient_medical_history
                (patient_id, other_conditions, allergies, previous_hospitalizations, previous_complications,
                 family_history, last_checkup_date, additional_notes, onboarding_completed, onboarding_completed_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, NOW())
             ON DUPLICATE KEY UPDATE
                other_conditions = VALUES(other_conditions),
                allergies = VALUES(allergies),
                previous_hospitalizations = VALUES(previous_hospitalizations),
                previous_complications = VALUES(previous_complications),
                family_history = VALUES(family_history),
                last_checkup_date = VALUES(last_checkup_date),
                additional_notes = VALUES(additional_notes),
                onboarding_completed = 1,
                onboarding_completed_at = COALESCE(onboarding_completed_at, NOW())`,
            [
                patientId, h.other_conditions, h.allergies, h.previous_hospitalizations,
                JSON.stringify(h.previous_complications), JSON.stringify(h.family_history),
                h.last_checkup_date, h.additional_notes
            ]
        );

        if (!alreadyCompleted) {
            const r = data.readings;
            const now = getKathmanduNow();
            // Past date -> noon of that day; today (or no date) -> right now
            const recordedAt = r.measured_on && r.measured_on < now.date ? `${r.measured_on} 12:00:00` : now.dateTime;
            const note = "Self-reported when the health profile was created.";

            if (data.conditions.has_diabetes) {
                if (r.fasting !== null) {
                    await connection.query(
                        `INSERT INTO glucose_readings (patient_id, glucose_level, unit, reading_type, recorded_at, notes)
                         VALUES (?, ?, ?, 'fasting', ?, ?)`,
                        [patientId, r.fasting, r.unit, recordedAt, note]
                    );
                    readingsSaved++;
                }
                if (r.postMeal !== null) {
                    await connection.query(
                        `INSERT INTO glucose_readings (patient_id, glucose_level, unit, reading_type, recorded_at, notes)
                         VALUES (?, ?, ?, 'after_meal', ?, ?)`,
                        [patientId, r.postMeal, r.unit, recordedAt, note]
                    );
                    readingsSaved++;
                }
            }
            if (data.conditions.has_diabetes && r.hba1c !== null) {
                await connection.query(
                    `INSERT INTO hba1c_records (patient_id, hba1c_value, test_date, notes)
                     VALUES (?, ?, ?, ?)`,
                    [patientId, r.hba1c, r.hba1c_date || now.date, note]
                );
                readingsSaved++;
            }
            if (data.conditions.has_hypertension && r.systolic !== null) {
                await connection.query(
                    `INSERT INTO blood_pressure_readings (patient_id, systolic_pressure, diastolic_pressure, recorded_at, notes)
                     VALUES (?, ?, ?, ?, ?)`,
                    [patientId, r.systolic, r.diastolic, recordedAt, note]
                );
                readingsSaved++;
            }
        }

        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }

    // Medicines go through the same code as the "Add medication" page
    // (dose-time schedules, duplicate check, drug-interaction alerts).
    const summary = {
        readings_saved: readingsSaved,
        medications_added: 0,
        previous_medications_added: 0,
        interaction_alerts: 0,
        warnings: []
    };

    if (!alreadyCompleted) {
        for (const med of medications.current) {
            const result = await medicalRecordService.addMedicationRecord({ patient_id: patientId, ...med });
            if (result.error) {
                summary.warnings.push(result.message);
            } else {
                summary.medications_added++;
                summary.interaction_alerts += result.interaction_alerts;
            }
        }
        for (const med of medications.previous) {
            const result = await medicalRecordService.addMedicationRecord({ patient_id: patientId, ...med });
            if (result.error) summary.warnings.push(result.message);
            else summary.previous_medications_added++;
        }
    }

    return summary;
};

module.exports = { getHealthProfile, validatePayload, saveHealthProfile };
