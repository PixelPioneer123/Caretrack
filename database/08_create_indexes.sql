-- ============================================
-- Chronic Care Management System
-- Database Indexes  (safe to run more than once)
-- ============================================

USE chronic_care_db;

DROP PROCEDURE IF EXISTS create_index_if_missing;

DELIMITER $$
CREATE PROCEDURE create_index_if_missing(
    IN p_table VARCHAR(64),
    IN p_index VARCHAR(64),
    IN p_columns VARCHAR(255)
)
BEGIN
    IF (SELECT COUNT(*)
        FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = p_table
          AND INDEX_NAME = p_index) = 0 THEN
        SET @ddl = CONCAT('CREATE INDEX `', p_index, '` ON `', p_table, '` (', p_columns, ')');
        PREPARE stmt FROM @ddl;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END$$
DELIMITER ;

CALL create_index_if_missing('glucose_readings',       'idx_glucose_patient_recorded',        'patient_id, recorded_at');
CALL create_index_if_missing('blood_pressure_readings','idx_bp_patient_recorded',             'patient_id, recorded_at');
CALL create_index_if_missing('medication_records',     'idx_medication_patient_status',       'patient_id, medication_status');
CALL create_index_if_missing('medication_schedules',   'idx_schedule_medication_active_time', 'medication_record_id, is_active, scheduled_time');
CALL create_index_if_missing('safety_alerts',          'idx_alert_patient_status_date',       'patient_id, alert_status, created_at');

DROP PROCEDURE IF EXISTS create_index_if_missing;
