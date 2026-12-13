
-- ============================================
-- Chronic Care Management System
-- Database Indexes
-- ============================================

USE chronic_care_db;

-- ============================================
-- 1. Glucose Readings Index
-- ============================================

CREATE INDEX idx_glucose_patient_recorded
ON glucose_readings (patient_id, recorded_at);


-- ============================================
-- 2. Blood Pressure Readings Index
-- ============================================

CREATE INDEX idx_bp_patient_recorded
ON blood_pressure_readings (patient_id, recorded_at);


-- ============================================
-- 3. Medication Records Index
-- ============================================

CREATE INDEX idx_medication_patient_status
ON medication_records (patient_id, medication_status);


-- ============================================
-- 4. Medication Schedules Index
-- ============================================

CREATE INDEX idx_schedule_medication_active_time
ON medication_schedules (
    medication_record_id,
    is_active,
    scheduled_time
);


-- ============================================
-- 5. Safety Alerts Index
-- ============================================

CREATE INDEX idx_alert_patient_status_date
ON safety_alerts (
    patient_id,
    alert_status,
    created_at
);
