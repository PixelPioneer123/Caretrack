const pool = require("../config/db");

const getOverview = async () => {
    const [[userCounts]] = await pool.query(`
        SELECT
            COUNT(*) AS total_users,
            SUM(account_status = 'active') AS active_accounts,
            SUM(account_status = 'inactive') AS inactive_accounts
        FROM users
    `);

    const [[patientCounts]] = await pool.query(
        "SELECT COUNT(*) AS total_patients FROM patients"
    );

    return {
        total_users: Number(userCounts.total_users || 0),
        active_accounts: Number(userCounts.active_accounts || 0),
        inactive_accounts: Number(userCounts.inactive_accounts || 0),
        total_patients: Number(patientCounts.total_patients || 0)
    };
};

const getUserCounts = async () => {
    const [rows] = await pool.query(`
        SELECT role, account_status, COUNT(*) AS total
        FROM users
        GROUP BY role, account_status
        ORDER BY role, account_status
    `);
    return rows.map(row => ({ ...row, total: Number(row.total) }));
};

const getRecentRegistrations = async (limit = 10) => {
    const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);
    const [rows] = await pool.query(`
        SELECT user_id, full_name, role, account_status, created_at
        FROM users
        ORDER BY created_at DESC, user_id DESC
        LIMIT ?
    `, [safeLimit]);
    return rows;
};

// Return only operational metadata from the log table. Do not expose arbitrary
// log payloads/descriptions which could contain patient or medical information.
const getRecentActivityLogs = async (limit = 20) => {
    const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 50);
    const [columns] = await pool.query(
        `SELECT COLUMN_NAME
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = 'admin_activity_logs'`
    );

    if (!columns.length) {
        return { available: false, data: [] };
    }

    const existing = new Set(columns.map(row => row.COLUMN_NAME));
    const candidates = [
        "log_id", "activity_log_id", "admin_activity_id",
        "admin_user_id", "action", "action_type", "activity_type",
        "ip_address", "created_at", "activity_date", "logged_at", "performed_at"
    ];
    const selected = candidates.filter(column => existing.has(column));

    if (!selected.length) {
        return { available: false, data: [] };
    }

    const timeColumn = ["created_at", "activity_date", "logged_at", "performed_at"]
        .find(column => existing.has(column));
    const orderColumn = timeColumn || selected.find(column =>
        ["log_id", "activity_log_id", "admin_activity_id"].includes(column)
    );

    const selectSql = selected.map(column => `\`${column}\``).join(", ");
    const orderSql = orderColumn ? ` ORDER BY \`${orderColumn}\` DESC` : "";
    const [rows] = await pool.query(
        `SELECT ${selectSql} FROM admin_activity_logs${orderSql} LIMIT ?`,
        [safeLimit]
    );

    return { available: true, data: rows };
};

const getSystemSummary = async () => {
    // Aggregate counts only; no patient-level values or record contents are returned.
    const tables = [
        "glucose_readings",
        "blood_pressure_readings",
        "medication_records",
        "medication_schedules",
        "medication_logs",
        "health_reports",
        "safety_alerts",
        "admin_activity_logs"
    ];

    const [availableTables] = await pool.query(
        `SELECT TABLE_NAME
         FROM INFORMATION_SCHEMA.TABLES
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_TYPE = 'BASE TABLE'`
    );
    const available = new Set(availableTables.map(row => row.TABLE_NAME));
    const summary = {};

    for (const table of tables) {
        if (!available.has(table)) {
            summary[table] = null;
            continue;
        }
        const [rows] = await pool.query(`SELECT COUNT(*) AS total FROM \`${table}\``);
        summary[table] = Number(rows[0].total);
    }

    return summary;
};

module.exports = {
    getOverview,
    getUserCounts,
    getRecentRegistrations,
    getRecentActivityLogs,
    getSystemSummary
};
