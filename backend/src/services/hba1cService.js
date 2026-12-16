const pool = require("../config/db");

// Estimated average glucose from HbA1c (ADAG study formula):
//   eAG (mg/dL) = 28.7 x HbA1c - 46.7        eAG (mmol/L) = eAG(mg/dL) / 18.016
const estimateAverageGlucose = (hba1c) => {
    const mgdl = 28.7 * Number(hba1c) - 46.7;
    return { mgdl: Math.round(mgdl), mmol: Math.round((mgdl / 18.016) * 10) / 10 };
};

// A commonly used general target for many adults with diabetes. Individual targets differ.
const GENERAL_TARGET = 7.0;

const todayInKathmandu = () =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kathmandu" }).format(new Date());

// "2026-10-31" + 3 months -> "2027-01-31" (clamped to the last day of shorter months)
const addMonths = (dateStr, months) => {
    const [y, m, d] = dateStr.split("-").map(Number);
    const target = new Date(Date.UTC(y, m - 1 + months, 1));
    const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
    target.setUTCDate(Math.min(d, lastDay));
    return target.toISOString().slice(0, 10);
};

const daysBetween = (fromStr, toStr) =>
    Math.round((new Date(`${toStr}T00:00:00Z`) - new Date(`${fromStr}T00:00:00Z`)) / 86400000);

const patientHasDiabetes = async (patientId) => {
    const [rows] = await pool.query(
        `SELECT pd.diabetes_type
         FROM patient_diseases pd
         INNER JOIN diseases d ON pd.disease_id = d.disease_id
         WHERE pd.patient_id = ? AND d.disease_name = 'Diabetes' AND pd.diagnosis_status = 'active'
         LIMIT 1`,
        [patientId]
    );
    return rows.length > 0 ? { diabetes: true, diabetes_type: rows[0].diabetes_type } : { diabetes: false };
};

const listRecords = async (patientId) => {
    const [rows] = await pool.query(
        `SELECT hba1c_id, patient_id, hba1c_value, lab_name, next_test_months, notes,
                DATE_FORMAT(test_date, '%Y-%m-%d') AS test_date, created_at
         FROM hba1c_records
         WHERE patient_id = ?
         ORDER BY test_date DESC, hba1c_id DESC`,
        [patientId]
    );
    return rows.map((r) => ({
        ...r,
        hba1c_value: Number(r.hba1c_value),
        eag: estimateAverageGlucose(r.hba1c_value)
    }));
};

// rows are newest first
const buildSummary = (rows, diabetesType) => {
    const today = todayInKathmandu();
    const latest = rows[0] || null;
    const previous = rows[1] || null;

    let change = null;
    if (latest && previous) {
        const diff = Math.round((latest.hba1c_value - previous.hba1c_value) * 100) / 100;
        change = { points: Math.abs(diff), direction: diff < 0 ? "down" : diff > 0 ? "up" : "same" };
    }

    let nextTest = null;
    if (latest) {
        if (latest.next_test_months) {
            const dueDate = addMonths(latest.test_date, latest.next_test_months);
            const days = daysBetween(today, dueDate);
            nextTest = {
                due_date: dueDate,
                days_until: days,
                status: days < 0 ? "overdue" : days <= 14 ? "due_soon" : "ok"
            };
        } else {
            nextTest = { due_date: null, days_until: null, status: "not_set" };
        }
    }

    return {
        total_tests: rows.length,
        latest,
        previous,
        change,
        general_target: GENERAL_TARGET,
        above_general_target: latest ? latest.hba1c_value > GENERAL_TARGET : null,
        pregnancy_note: diabetesType === "gestational",
        next_test: nextTest
    };
};

const getOverview = async (patientId) => {
    const status = await patientHasDiabetes(patientId);
    if (!status.diabetes) return { diabetes: false };
    const records = await listRecords(patientId);
    return { diabetes: true, records, summary: buildSummary(records, status.diabetes_type) };
};

const addRecord = async (patientId, data) => {
    const [dup] = await pool.query(
        "SELECT hba1c_id FROM hba1c_records WHERE patient_id = ? AND test_date = ? AND hba1c_value = ? LIMIT 1",
        [patientId, data.test_date, data.hba1c_value]
    );
    if (dup.length > 0) return { error: "DUPLICATE" };

    const [result] = await pool.query(
        `INSERT INTO hba1c_records (patient_id, hba1c_value, test_date, lab_name, next_test_months, notes)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [patientId, data.hba1c_value, data.test_date, data.lab_name, data.next_test_months, data.notes]
    );
    return { hba1c_id: result.insertId };
};

const updateRecord = async (patientId, hba1cId, data) => {
    // The record must exist and belong to this patient (check first, so an unknown id is a 404)
    const [existing] = await pool.query(
        "SELECT hba1c_id FROM hba1c_records WHERE hba1c_id = ? AND patient_id = ?",
        [hba1cId, patientId]
    );
    if (existing.length === 0) return { error: "NOT_FOUND" };

    const [dup] = await pool.query(
        `SELECT hba1c_id FROM hba1c_records
         WHERE patient_id = ? AND test_date = ? AND hba1c_value = ? AND hba1c_id <> ? LIMIT 1`,
        [patientId, data.test_date, data.hba1c_value, hba1cId]
    );
    if (dup.length > 0) return { error: "DUPLICATE" };

    const [result] = await pool.query(
        `UPDATE hba1c_records
         SET hba1c_value = ?, test_date = ?, lab_name = ?, next_test_months = ?, notes = ?
         WHERE hba1c_id = ? AND patient_id = ?`,
        [data.hba1c_value, data.test_date, data.lab_name, data.next_test_months, data.notes, hba1cId, patientId]
    );
    return result.affectedRows === 0 ? { error: "NOT_FOUND" } : { hba1c_id: hba1cId };
};

const deleteRecord = async (patientId, hba1cId) => {
    const [result] = await pool.query(
        "DELETE FROM hba1c_records WHERE hba1c_id = ? AND patient_id = ?",
        [hba1cId, patientId]
    );
    return result.affectedRows > 0;
};

module.exports = {
    estimateAverageGlucose,
    patientHasDiabetes,
    listRecords,
    getOverview,
    addRecord,
    updateRecord,
    deleteRecord
};
