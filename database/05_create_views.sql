-- ============================================
-- Chronic Care Management System
-- Database Views
-- ============================================

USE chronic_care_db;

-- View definitions will be added below.

-- ============================================
-- 1. Patient Profiles View
-- This view combines the patients and users tables so we can retrieve patient information and account details in one query.
-- ============================================

CREATE OR REPLACE VIEW v_patient_profiles AS
SELECT
    p.patient_id,
    u.user_id,
    u.full_name,
    u.email,
    u.phone,
    p.date_of_birth,
    p.gender,
    p.blood_group,
    p.emergency_contact_name,
    p.emergency_contact_phone,
    p.address,
    u.account_status,
    p.created_at
FROM patients p
INNER JOIN users u
    ON p.user_id = u.user_id;

    /* Why is this useful?

Instead of writing a JOIN every time you need patient information, you can simply run:
SELECT * FROM v_patient_profiles;  */


-- ============================================
-- 2. Patient Medications View
-- This view combines three tables:
-- patients
-- medication_records
-- medicines
-- It will show which medicines are associated with each patient, including dosage and medication status.
-- ============================================

CREATE OR REPLACE VIEW v_patient_medications AS
SELECT
    p.patient_id,
    u.full_name,
    mr.medication_record_id,
    m.medicine_id,
    m.medicine_name,
    m.generic_name,
    mr.dosage,
    mr.frequency,
    mr.route,
    mr.start_date,
    mr.end_date,
    mr.prescribed_by,
    mr.medication_status
FROM medication_records mr
INNER JOIN patients p
    ON mr.patient_id = p.patient_id
INNER JOIN users u
    ON p.user_id = u.user_id
INNER JOIN medicines m
    ON mr.medicine_id = m.medicine_id;


    /*Why is this useful?
Instead of manually joining four tables whenever you want a patient's medication information, you can run:
SELECT *
FROM v_patient_medications;


You can also retrieve medications for a particular patient:
SELECT *
FROM v_patient_medications
WHERE patient_id = 1; */



-- ============================================
-- 3. Medication Schedule Details View
/* This view combines four tables:
- medication_schedules
- medication_records
- patients
- medicines
- users
It will show which patient needs to take which medicine and at what time.*/
-- ============================================

CREATE OR REPLACE VIEW v_medication_schedule_details AS
SELECT
    ms.schedule_id,
    p.patient_id,
    u.full_name,
    mr.medication_record_id,
    m.medicine_name,
    mr.dosage,
    mr.frequency,
    ms.scheduled_time,
    ms.instructions AS schedule_instructions,
    ms.is_active
FROM medication_schedules ms
INNER JOIN medication_records mr
    ON ms.medication_record_id = mr.medication_record_id
INNER JOIN patients p
    ON mr.patient_id = p.patient_id
INNER JOIN users u
    ON p.user_id = u.user_id
INNER JOIN medicines m
    ON mr.medicine_id = m.medicine_id;



    /* What can you do with this view?
Retrieve all medication schedules:
SELECT * FROM v_medication_schedule_details;


Retrieve only Aarav's medication schedules:
SELECT *
FROM v_medication_schedule_details
WHERE patient_id = 1;*/



-- ============================================
-- 4. Patient Disease Details View
-- ============================================

CREATE OR REPLACE VIEW v_patient_disease_details AS
SELECT
    pd.patient_disease_id,
    p.patient_id,
    u.full_name,
    d.disease_id,
    d.disease_name,
    pd.diagnosis_date,
    pd.diagnosis_status,
    pd.notes
FROM patient_diseases pd
INNER JOIN patients p
    ON pd.patient_id = p.patient_id
INNER JOIN users u
    ON p.user_id = u.user_id
INNER JOIN diseases d
    ON pd.disease_id = d.disease_id;