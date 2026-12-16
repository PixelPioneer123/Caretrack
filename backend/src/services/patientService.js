const pool = require("../config/db");   //imports mysql connection pool 


// ---------------------------------------------------------------
// Health conditions (diabetes / hypertension)
// ---------------------------------------------------------------
const DIABETES_TYPES = ["type_1", "type_2", "gestational", "unknown"];
const DIAGNOSED_BY = ["doctor", "hospital", "other"];

const isValidDateString = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const d = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
};

// "Today" as a YYYY-MM-DD string in Nepal time (matches the rest of the app)
const todayInKathmandu = () =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kathmandu" }).format(new Date());

// Returns an error message, or null when the conditions are valid.
const validateConditions = (c) => {
    if (!c || typeof c !== "object") {
        return "Please select at least one condition (diabetes, high blood pressure, or both).";
    }
    if (!c.has_diabetes && !c.has_hypertension) {
        return "Please select at least one condition (diabetes, high blood pressure, or both).";
    }
    if (c.has_diabetes && !DIABETES_TYPES.includes(c.diabetes_type)) {
        return "Please choose the type of diabetes (Type 1, Type 2, Gestational or Not sure).";
    }

    for (const key of ["diabetes", "hypertension"]) {
        if (!c[`has_${key}`]) continue;
        const date = c[`${key}_diagnosis_date`];
        const by = c[`${key}_diagnosed_by`];
        const label = key === "diabetes" ? "diabetes" : "high blood pressure";

        if (date !== undefined && date !== null && date !== "") {
            if (!isValidDateString(date)) return `The ${label} diagnosis date is not valid.`;
            if (date > todayInKathmandu()) return `The ${label} diagnosis date cannot be in the future.`;
        }
        if (by !== undefined && by !== null && by !== "" && !DIAGNOSED_BY.includes(by)) {
            return `Please choose who diagnosed your ${label} (Doctor, Hospital or Other).`;
        }
    }
    return null;
};

// Clean the conditions object coming from the request body
const normalizeConditions = (c) => {
    const clean = (v) => (v === undefined || v === null || v === "" ? null : v);
    return {
        has_diabetes: Boolean(c.has_diabetes),
        diabetes_type: c.has_diabetes ? c.diabetes_type : null,
        diabetes_diagnosis_date: c.has_diabetes ? clean(c.diabetes_diagnosis_date) : null,
        diabetes_diagnosed_by: c.has_diabetes ? clean(c.diabetes_diagnosed_by) : null,
        has_hypertension: Boolean(c.has_hypertension),
        hypertension_diagnosis_date: c.has_hypertension ? clean(c.hypertension_diagnosis_date) : null,
        hypertension_diagnosed_by: c.has_hypertension ? clean(c.hypertension_diagnosed_by) : null
    };
};

// Save conditions inside an existing transaction.
const saveConditions = async (connection, patientId, c) => {
    const [diseases] = await connection.query(
        "SELECT disease_id, disease_name FROM diseases WHERE disease_name IN ('Diabetes','Hypertension')"
    );
    const ids = Object.fromEntries(diseases.map((d) => [d.disease_name, d.disease_id]));
    if (!ids.Diabetes || !ids.Hypertension) {
        throw new Error("Reference diseases are missing. Run database/10_conditions_and_medication_update.sql.");
    }

    const apply = async (diseaseId, active, diabetesType, diagnosisDate, diagnosedBy) => {
        if (active) {
            await connection.query(
                `INSERT INTO patient_diseases
                    (patient_id, disease_id, diagnosis_date, diagnosis_status, diabetes_type, diagnosed_by)
                 VALUES (?, ?, ?, 'active', ?, ?)
                 ON DUPLICATE KEY UPDATE
                    diagnosis_status = 'active',
                    diabetes_type = VALUES(diabetes_type),
                    diagnosis_date = COALESCE(VALUES(diagnosis_date), diagnosis_date),
                    diagnosed_by = COALESCE(VALUES(diagnosed_by), diagnosed_by)`,
                [patientId, diseaseId, diagnosisDate || null, diabetesType, diagnosedBy || null]
            );
        } else {
            await connection.query(
                `UPDATE patient_diseases
                 SET diagnosis_status = 'resolved', diabetes_type = NULL
                 WHERE patient_id = ? AND disease_id = ?`,
                [patientId, diseaseId]
            );
        }
    };

    await apply(ids.Diabetes, Boolean(c.has_diabetes), c.has_diabetes ? c.diabetes_type : null,
        c.diabetes_diagnosis_date, c.diabetes_diagnosed_by);
    await apply(ids.Hypertension, Boolean(c.has_hypertension), null,
        c.hypertension_diagnosis_date, c.hypertension_diagnosed_by);
};

const getPatientConditions = async (patientId) => {
    const [rows] = await pool.query(`
        SELECT d.disease_name, pd.diabetes_type, pd.diagnosed_by,
               DATE_FORMAT(pd.diagnosis_date, '%Y-%m-%d') AS diagnosis_date
        FROM patient_diseases pd
        INNER JOIN diseases d ON pd.disease_id = d.disease_id
        WHERE pd.patient_id = ? AND pd.diagnosis_status = 'active'
    `, [patientId]);

    const diabetes = rows.find((r) => r.disease_name === "Diabetes");
    const hypertension = rows.find((r) => r.disease_name === "Hypertension");
    return {
        has_diabetes: Boolean(diabetes),
        diabetes_type: diabetes ? diabetes.diabetes_type : null,
        diabetes_diagnosis_date: diabetes ? diabetes.diagnosis_date : null,
        diabetes_diagnosed_by: diabetes ? diabetes.diagnosed_by : null,
        has_hypertension: Boolean(hypertension),
        hypertension_diagnosis_date: hypertension ? hypertension.diagnosis_date : null,
        hypertension_diagnosed_by: hypertension ? hypertension.diagnosed_by : null
    };
};

// Get all patients
const getAllPatients = async () => {
    // Admin account directory: deliberately excludes private health/demographic fields.
    const [rows] = await pool.query(`
        SELECT
            p.patient_id,
            u.user_id,
            u.full_name,
            u.email,
            u.phone,
            u.account_status,
            u.created_at
        FROM patients p
        INNER JOIN users u ON p.user_id = u.user_id
        ORDER BY p.patient_id ASC
    `);
    return rows;
};


// Get a patient by ID
const getPatientById = async (patientId) => {
    const [rows] = await pool.query(`
        SELECT
            p.patient_id,
            p.user_id,
            u.full_name,
            u.email,
            u.phone,
            p.date_of_birth,
            p.gender,
            p.blood_group,
            p.address,
            p.created_at
        FROM patients p
        INNER JOIN users u
            ON p.user_id = u.user_id
        WHERE p.patient_id = ?
        AND u.account_status = 'active'    `, [patientId]);

    return rows[0];
};


// Create a new patient
const createPatient = async (patientData) => {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        // Insert user account information
        const [userResult] = await connection.query(`
            INSERT INTO users (full_name, email, phone, password_hash, role)
            VALUES (?, ?, ?, ?, 'patient')
        `, [
            patientData.full_name,
            patientData.email,
            patientData.phone,
            patientData.password_hash
        ]);

        const userId = userResult.insertId;

        // Insert patient information
        const [patientResult] = await connection.query(`
            INSERT INTO patients
            (user_id, date_of_birth, gender, blood_group, address)
            VALUES (?, ?, ?, ?, ?)
        `, [
            userId,
            patientData.date_of_birth,
            patientData.gender,
            patientData.blood_group,
            patientData.address
        ]);

        // Save the selected conditions (diabetes type / hypertension)
        if (patientData.conditions) {
            await saveConditions(connection, patientResult.insertId, patientData.conditions);
        }

        await connection.commit();

        return {
            user_id: userId,
            patient_id: patientResult.insertId
        };

    } catch (error) {
        await connection.rollback();
        throw error;

    } finally {
        connection.release();
    }
};


// Update patient information
const updatePatient = async (patientId, patientData) => {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        // Find the user ID linked to this patient
        const [patientRows] = await connection.query(`
    SELECT p.user_id
    FROM patients p
    INNER JOIN users u
        ON p.user_id = u.user_id
    WHERE p.patient_id = ?
    AND u.account_status = 'active'
`, [patientId]);
        // Check whether patient exists
        if (patientRows.length === 0) {
            await connection.rollback();
            return null;
        }

        const userId = patientRows[0].user_id;

        // Update user account information
        await connection.query(`
            UPDATE users
            SET full_name = ?, email = ?, phone = ?
            WHERE user_id = ?
        `, [
            patientData.full_name,
            patientData.email,
            patientData.phone,
            userId
        ]);

        // Update patient information
        await connection.query(`
            UPDATE patients
            SET date_of_birth = ?, gender = ?, blood_group = ?, address = ?
            WHERE patient_id = ?
        `, [
            patientData.date_of_birth,
            patientData.gender,
            patientData.blood_group,
            patientData.address,
            patientId
        ]);

        if (patientData.conditions) {
            await saveConditions(connection, patientId, patientData.conditions);
        }

        await connection.commit();

        return {
            patient_id: patientId,
            user_id: userId
        };

    } catch (error) {
        await connection.rollback();
        throw error;

    } finally {
        connection.release();
    }
};

// Delete patient by deactivating their account
const deletePatient = async (patientId) => {
    const connection = await pool.getConnection();

    try {
        // Find the patient and linked user
        const [rows] = await connection.query(`
    SELECT
        users.user_id,
        users.account_status
    FROM users
    INNER JOIN patients
        ON users.user_id = patients.user_id
    WHERE patients.patient_id = ?
`, [patientId]);

        // Check whether patient exists
        if (rows.length === 0) {
            return null;
        }

        const userId = rows[0].user_id;

        // Deactivate the patient account
        await connection.query(`
            UPDATE users
            SET account_status = 'inactive'
            WHERE user_id = ?
        `, [userId]);

        return {
            patient_id: patientId,
            user_id: userId,
            account_status: "inactive"
        };

    } finally {
        connection.release();
    }
};

// Find active user by email for login
const getUserByEmail = async (email) => {
    const [rows] = await pool.query(`
        SELECT
            user_id,
            full_name,
            email,
            password_hash,
            role,
            account_status
        FROM users
        WHERE email = ?
        AND account_status = 'active'
    `, [email]);

    return rows[0];
};


const getPatientByUserId = async (userId) => {
    const [rows] = await pool.query(`
        SELECT
            p.patient_id,
            p.user_id,
            u.full_name,
            u.email,
            u.phone,
            p.date_of_birth,
            p.gender,
            p.blood_group,
            p.address,
            p.created_at
        FROM patients p
        INNER JOIN users u ON p.user_id = u.user_id
        WHERE p.user_id = ?
          AND u.account_status = 'active'
        LIMIT 1
    `, [userId]);

    const patient = rows[0];
    if (!patient) return patient;

    patient.conditions = await getPatientConditions(patient.patient_id);

    // Has the patient finished the health-profile questionnaire?
    // (Never let this block login if the migration has not been run yet.)
    try {
        const [history] = await pool.query(
            "SELECT onboarding_completed FROM patient_medical_history WHERE patient_id = ?",
            [patient.patient_id]
        );
        patient.health_profile_completed = Boolean(history[0] && history[0].onboarding_completed);
    } catch (error) {
        patient.health_profile_completed = false;
    }

    return patient;
};


module.exports = {
    getAllPatients,
    getPatientById,
    createPatient,
    updatePatient,
    deletePatient,
    getUserByEmail,
    getPatientByUserId,
    getPatientConditions,
    validateConditions,
    normalizeConditions,
    saveConditions,
    isValidDateString,
    todayInKathmandu
};
