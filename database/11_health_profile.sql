-- ============================================================
-- 11. Health profile questionnaire, diagnosis details, more medicines
-- Run AFTER 10_conditions_and_medication_update.sql. Safe to run more than once.
-- ============================================================
USE chronic_care_db;

-- 1. diabetes_type: make sure the column exists and allows all four answers
SET @col_exists = (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = 'chronic_care_db' AND TABLE_NAME = 'patient_diseases' AND COLUMN_NAME = 'diabetes_type');
SET @ddl = IF(@col_exists = 0,
    "ALTER TABLE patient_diseases ADD COLUMN diabetes_type ENUM('type_1','type_2','gestational','unknown') NULL AFTER diagnosis_status",
    "ALTER TABLE patient_diseases MODIFY COLUMN diabetes_type ENUM('type_1','type_2','gestational','unknown') NULL");
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- 2. Who diagnosed the condition (Doctor / Hospital / Other)
SET @col_exists = (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = 'chronic_care_db' AND TABLE_NAME = 'patient_diseases' AND COLUMN_NAME = 'diagnosed_by');
SET @ddl = IF(@col_exists = 0,
    "ALTER TABLE patient_diseases ADD COLUMN diagnosed_by ENUM('doctor','hospital','other') NULL AFTER diabetes_type",
    "SELECT 'diagnosed_by column already exists' AS info");
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- 3. Medical history (one row per patient). Disease dates / types stay in patient_diseases.
CREATE TABLE IF NOT EXISTS patient_medical_history (
    history_id                INT NOT NULL AUTO_INCREMENT,
    patient_id                INT NOT NULL,
    other_conditions          TEXT NULL,
    allergies                 TEXT NULL,
    previous_hospitalizations TEXT NULL,
    previous_complications    JSON NULL,
    family_history            JSON NULL,
    last_checkup_date         DATE NULL,
    additional_notes          TEXT NULL,
    onboarding_completed      TINYINT(1) NOT NULL DEFAULT 0,
    onboarding_completed_at   DATETIME NULL,
    created_at                TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (history_id),
    UNIQUE KEY unique_history_patient (patient_id),
    CONSTRAINT fk_history_patient FOREIGN KEY (patient_id)
        REFERENCES patients (patient_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 4. More standard medicines (WHO ATC classes for diabetes, insulin, blood pressure).
--    The optional script backend/scripts/import-medicines.js can add many more from a public API.
INSERT INTO medicines (medicine_name, generic_name, brand_name, medicine_type, description, usage_instructions)
SELECT t.medicine_name, t.medicine_name, NULL, t.medicine_type,
       'Standard generic medicine (WHO ATC classification).',
       'Use only as prescribed by a qualified healthcare professional.'
FROM (
    SELECT 'Pioglitazone' AS medicine_name, 'Antidiabetic' AS medicine_type
    UNION ALL SELECT 'Glipizide', 'Antidiabetic'
    UNION ALL SELECT 'Linagliptin', 'Antidiabetic'
    UNION ALL SELECT 'Vildagliptin', 'Antidiabetic'
    UNION ALL SELECT 'Dapagliflozin', 'Antidiabetic'
    UNION ALL SELECT 'Empagliflozin', 'Antidiabetic'
    UNION ALL SELECT 'Acarbose', 'Antidiabetic'
    UNION ALL SELECT 'Liraglutide', 'Antidiabetic'
    UNION ALL SELECT 'Insulin Lispro', 'Insulin'
    UNION ALL SELECT 'Insulin Detemir', 'Insulin'
    UNION ALL SELECT 'Insulin Degludec', 'Insulin'
    UNION ALL SELECT 'Insulin Isophane (NPH)', 'Insulin'
    UNION ALL SELECT 'Metoprolol', 'Antihypertensive'
    UNION ALL SELECT 'Propranolol', 'Antihypertensive'
    UNION ALL SELECT 'Carvedilol', 'Antihypertensive'
    UNION ALL SELECT 'Nifedipine', 'Antihypertensive'
    UNION ALL SELECT 'Verapamil', 'Antihypertensive'
    UNION ALL SELECT 'Diltiazem', 'Antihypertensive'
    UNION ALL SELECT 'Ramipril', 'Antihypertensive'
    UNION ALL SELECT 'Perindopril', 'Antihypertensive'
    UNION ALL SELECT 'Valsartan', 'Antihypertensive'
    UNION ALL SELECT 'Candesartan', 'Antihypertensive'
    UNION ALL SELECT 'Olmesartan', 'Antihypertensive'
    UNION ALL SELECT 'Clonidine', 'Antihypertensive'
    UNION ALL SELECT 'Methyldopa', 'Antihypertensive'
    UNION ALL SELECT 'Prazosin', 'Antihypertensive'
    UNION ALL SELECT 'Doxazosin', 'Antihypertensive'
    UNION ALL SELECT 'Spironolactone', 'Diuretic'
    UNION ALL SELECT 'Indapamide', 'Diuretic'
    UNION ALL SELECT 'Chlorthalidone', 'Diuretic'
) AS t
WHERE NOT EXISTS (SELECT 1 FROM medicines m WHERE LOWER(m.medicine_name) = LOWER(t.medicine_name));

-- 5. Demo accounts: the sample users were inserted with a hash that is not bcrypt, so nobody
--    could log in. Give them a real bcrypt hash. Demo password for all @example.com accounts:
--        Admin@12345
--    (Change it before any real use.)
UPDATE users
SET password_hash = '$2b$10$viQDco.lqG/KVkbAGTIq7uUolUQENFlyHTE.AoRlGzD7XkcVIRuci'
WHERE email LIKE '%@example.com'
  AND password_hash NOT LIKE '$2%';
