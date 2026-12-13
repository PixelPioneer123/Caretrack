-- ============================================================
-- 10. Patient conditions (diabetes type) + medicine catalogue
-- Safe to run more than once.
-- Run:  mysql -u root -p -P 3308 chronic_care_db < 10_conditions_and_medication_update.sql
-- ============================================================
USE chronic_care_db;

-- 1. Store the diabetes type (Type 1 / Type 2) on the patient's diabetes record
SET @col_exists = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = 'chronic_care_db'
      AND TABLE_NAME   = 'patient_diseases'
      AND COLUMN_NAME  = 'diabetes_type'
);
SET @ddl = IF(@col_exists = 0,
    "ALTER TABLE patient_diseases ADD COLUMN diabetes_type ENUM('type_1','type_2') NULL AFTER diagnosis_status",
    "SELECT 'diabetes_type column already exists' AS info");
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 2. Make sure the two reference diseases exist
INSERT INTO diseases (disease_name, description)
SELECT 'Diabetes', 'A chronic condition affecting blood glucose regulation.'
WHERE NOT EXISTS (SELECT 1 FROM diseases WHERE disease_name = 'Diabetes');

INSERT INTO diseases (disease_name, description)
SELECT 'Hypertension', 'A chronic condition characterized by persistently elevated blood pressure.'
WHERE NOT EXISTS (SELECT 1 FROM diseases WHERE disease_name = 'Hypertension');

-- 3. A few more common medicines so patients can pick them from the list
--    (patients can also type any other medicine name when adding a medication)
INSERT INTO medicines (medicine_name, generic_name, brand_name, medicine_type, description, usage_instructions)
SELECT t.* FROM (
    SELECT 'Glibenclamide' AS medicine_name, 'Glibenclamide' AS generic_name, 'Daonil' AS brand_name, 'Antidiabetic' AS medicine_type,
           'An oral medicine used to help manage blood glucose in type 2 diabetes.' AS description,
           'Use only as prescribed by a qualified healthcare professional.' AS usage_instructions
    UNION ALL SELECT 'Gliclazide', 'Gliclazide', 'Diamicron', 'Antidiabetic',
           'An oral medicine used to help manage blood glucose in type 2 diabetes.',
           'Use only as prescribed by a qualified healthcare professional.'
    UNION ALL SELECT 'Sitagliptin', 'Sitagliptin', 'Januvia', 'Antidiabetic',
           'An oral medicine used in the management of type 2 diabetes.',
           'Use only as prescribed by a qualified healthcare professional.'
    UNION ALL SELECT 'Insulin Aspart', 'Insulin Aspart', 'NovoRapid', 'Insulin',
           'A rapid-acting insulin used around meal times.',
           'Dose and timing must follow the prescription.'
    UNION ALL SELECT 'Insulin Regular', 'Human Insulin', 'Actrapid', 'Insulin',
           'A short-acting insulin.',
           'Dose and timing must follow the prescription.'
    UNION ALL SELECT 'Atenolol', 'Atenolol', 'Tenormin', 'Antihypertensive',
           'A beta blocker used in the management of high blood pressure.',
           'Use only as prescribed by a qualified healthcare professional.'
    UNION ALL SELECT 'Bisoprolol', 'Bisoprolol', 'Concor', 'Antihypertensive',
           'A beta blocker used in the management of high blood pressure.',
           'Use only as prescribed by a qualified healthcare professional.'
    UNION ALL SELECT 'Enalapril', 'Enalapril', 'Vasotec', 'Antihypertensive',
           'An ACE inhibitor used in the management of high blood pressure.',
           'Use only as prescribed by a qualified healthcare professional.'
    UNION ALL SELECT 'Lisinopril', 'Lisinopril', 'Zestril', 'Antihypertensive',
           'An ACE inhibitor used in the management of high blood pressure.',
           'Use only as prescribed by a qualified healthcare professional.'
    UNION ALL SELECT 'Furosemide', 'Furosemide', 'Lasix', 'Diuretic',
           'A loop diuretic sometimes used in blood pressure and fluid management.',
           'Use only as prescribed by a qualified healthcare professional.'
) AS t
WHERE NOT EXISTS (SELECT 1 FROM medicines m WHERE m.medicine_name = t.medicine_name);

-- 4. Two example drug-interaction rows so the safety-alert feature has data to work with.
--    (Demo data for the project - a real deployment needs a clinically reviewed interaction source.)
INSERT IGNORE INTO drug_interactions (medicine_id_1, medicine_id_2, severity, description, recommendation)
SELECT LEAST(a.medicine_id, b.medicine_id), GREATEST(a.medicine_id, b.medicine_id), 'moderate',
       'Glimepiride combined with insulin may increase the risk of low blood glucose.',
       'Monitor blood glucose closely and consult your doctor or pharmacist.'
FROM medicines a JOIN medicines b
WHERE a.medicine_name = 'Glimepiride' AND b.medicine_name = 'Insulin Glargine';

INSERT IGNORE INTO drug_interactions (medicine_id_1, medicine_id_2, severity, description, recommendation)
SELECT LEAST(a.medicine_id, b.medicine_id), GREATEST(a.medicine_id, b.medicine_id), 'major',
       'Losartan and Telmisartan are both angiotensin receptor blockers; taking them together is generally not recommended.',
       'Do not combine unless specifically directed by your doctor.'
FROM medicines a JOIN medicines b
WHERE a.medicine_name = 'Losartan' AND b.medicine_name = 'Telmisartan';
