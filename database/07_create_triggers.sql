-- ============================================
-- Chronic Care Management System
-- Database Triggers
-- ============================================

USE chronic_care_db;

DELIMITER $$

-- Triggers will be added below.


-- ============================================
-- 1. Log New Medication Records
-- ============================================

DROP TRIGGER IF EXISTS trg_after_medication_insert$$

CREATE TRIGGER trg_after_medication_insert
AFTER INSERT ON medication_records
FOR EACH ROW
BEGIN
    INSERT INTO admin_activity_logs (
        admin_user_id,
        action_type,
        target_table,
        target_id,
        description,
        ip_address
    )
    VALUES (
        1,
        'CREATE',
        'medication_records',
        NEW.medication_record_id,
        CONCAT(
            'New medication record created for patient ID ',
            NEW.patient_id
        ),
        '127.0.0.1'
    );
END$$


-- ============================================
-- 2. Log Medication Record Updates
-- ============================================

DROP TRIGGER IF EXISTS trg_after_medication_update$$

CREATE TRIGGER trg_after_medication_update
AFTER UPDATE ON medication_records
FOR EACH ROW
BEGIN
    INSERT INTO admin_activity_logs (
        admin_user_id,
        action_type,
        target_table,
        target_id,
        description,
        ip_address
    )
    VALUES (
        1,
        'UPDATE',
        'medication_records',
        NEW.medication_record_id,
        CONCAT(
            'Medication record updated for patient ID ',
            NEW.patient_id
        ),
        '127.0.0.1'
    );
END$$

-- ============================================
-- 3. Log Medication Record Deletions
-- ============================================

DROP TRIGGER IF EXISTS trg_after_medication_delete$$

CREATE TRIGGER trg_after_medication_delete
AFTER DELETE ON medication_records
FOR EACH ROW
BEGIN
    INSERT INTO admin_activity_logs (
        admin_user_id,
        action_type,
        target_table,
        target_id,
        description,
        ip_address
    )
    VALUES (
        1,
        'DELETE',
        'medication_records',
        OLD.medication_record_id,
        CONCAT(
            'Medication record deleted for patient ID ',
            OLD.patient_id
        ),
        '127.0.0.1'
    );
END$$


-- ============================================
-- 4. Automatically Set Medication Taken Time
-- ============================================

DROP TRIGGER IF EXISTS trg_before_medication_log_insert$$

CREATE TRIGGER trg_before_medication_log_insert
BEFORE INSERT ON medication_logs
FOR EACH ROW
BEGIN
    IF NEW.dose_status = 'taken'
       AND NEW.actual_taken_at IS NULL THEN

        SET NEW.actual_taken_at = CURRENT_TIMESTAMP;

    END IF;
END$$


-- ============================================
-- 5. Automatically Set Alert Resolution Time
-- ============================================

DROP TRIGGER IF EXISTS trg_before_safety_alert_update$$

CREATE TRIGGER trg_before_safety_alert_update
BEFORE UPDATE ON safety_alerts
FOR EACH ROW
BEGIN
    IF NEW.alert_status = 'resolved'
       AND NEW.resolved_at IS NULL THEN

        SET NEW.resolved_at = CURRENT_TIMESTAMP;

    ELSEIF NEW.alert_status <> 'resolved' THEN

        SET NEW.resolved_at = NULL;

    END IF;
END$$


-- ============================================
-- 6. Deactivate Schedules for Inactive Medication
-- ============================================

DROP TRIGGER IF EXISTS trg_after_medication_status_update$$

CREATE TRIGGER trg_after_medication_status_update
AFTER UPDATE ON medication_records
FOR EACH ROW
BEGIN
    IF NEW.medication_status IN ('completed', 'discontinued')
       AND OLD.medication_status = 'active' THEN

        UPDATE medication_schedules
        SET is_active = 0
        WHERE medication_record_id = NEW.medication_record_id;

    END IF;
END$$


-- ============================================
-- 7. Prevent Scheduling Inactive Medications
-- ============================================

DROP TRIGGER IF EXISTS trg_before_schedule_insert$$

CREATE TRIGGER trg_before_schedule_insert
BEFORE INSERT ON medication_schedules
FOR EACH ROW
BEGIN
    DECLARE v_medication_status VARCHAR(20);

    SELECT medication_status
    INTO v_medication_status
    FROM medication_records
    WHERE medication_record_id = NEW.medication_record_id;

    IF v_medication_status <> 'active' THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Cannot create a schedule for an inactive medication';
    END IF;
END$$


-- ============================================
-- 8. Prevent Reactivating Inactive Schedules
-- ============================================

DROP TRIGGER IF EXISTS trg_before_schedule_update$$

CREATE TRIGGER trg_before_schedule_update
BEFORE UPDATE ON medication_schedules
FOR EACH ROW
BEGIN
    DECLARE v_medication_status VARCHAR(20);

    IF NEW.is_active = 1 AND OLD.is_active = 0 THEN

        SELECT medication_status
        INTO v_medication_status
        FROM medication_records
        WHERE medication_record_id = NEW.medication_record_id;

        IF v_medication_status <> 'active' THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Cannot activate a schedule for an inactive medication';
        END IF;

    END IF;
END$$


-- ============================================
-- 9. Set Resolution Time When Alert Is Created
-- ============================================

DROP TRIGGER IF EXISTS trg_before_safety_alert_insert$$

CREATE TRIGGER trg_before_safety_alert_insert
BEFORE INSERT ON safety_alerts
FOR EACH ROW
BEGIN
    IF NEW.alert_status = 'resolved'
       AND NEW.resolved_at IS NULL THEN

        SET NEW.resolved_at = CURRENT_TIMESTAMP;

    ELSEIF NEW.alert_status <> 'resolved' THEN

        SET NEW.resolved_at = NULL;

    END IF;
END$$



DELIMITER ;