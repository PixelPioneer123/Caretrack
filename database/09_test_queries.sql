
-- ============================================
-- Chronic Care Management System
-- Database Test Queries

/*Important notes:
- These queries are for later testing, not execution now.
- Queries 5.8 and 5.9 are intentionally expected to fail because the associated medication is marked completed by query 5.5.
- The deletion test creates and deletes a temporary medication record.*/
-- ============================================

USE chronic_care_db;


-- ============================================
-- 1. Basic Data Retrieval Tests
-- ============================================

-- 1.1 Retrieve all registered users
SELECT * FROM users;


-- 1.2 Retrieve all patient profiles
SELECT * FROM patients;


-- 1.3 Retrieve all available diseases
SELECT * FROM diseases;


-- 1.4 Retrieve all medicines
SELECT * FROM medicines;


-- 1.5 Retrieve all glucose readings
SELECT * FROM glucose_readings;


-- 1.6 Retrieve all blood pressure readings
SELECT * FROM blood_pressure_readings;


-- 1.7 Retrieve all medication records
SELECT * FROM medication_records;


-- 1.8 Retrieve all medication schedules
SELECT * FROM medication_schedules;


-- 1.9 Retrieve all safety alerts
SELECT * FROM safety_alerts;




-- ============================================
-- 2. JOIN and Relationship Tests
-- ============================================

-- 2.1 Retrieve patient names with their account details
SELECT
    p.patient_id,
    u.full_name,
    u.email,
    p.date_of_birth,
    p.gender
FROM patients p
INNER JOIN users u
    ON p.user_id = u.user_id;


-- 2.2 Retrieve patients and their diagnosed diseases
SELECT
    u.full_name,
    d.disease_name,
    pd.diagnosis_date,
    pd.diagnosis_status
FROM patient_diseases pd
INNER JOIN patients p
    ON pd.patient_id = p.patient_id
INNER JOIN users u
    ON p.user_id = u.user_id
INNER JOIN diseases d
    ON pd.disease_id = d.disease_id;


-- 2.3 Retrieve patient medication details
SELECT
    u.full_name,
    m.medicine_name,
    mr.dosage,
    mr.frequency,
    mr.medication_status
FROM medication_records mr
INNER JOIN patients p
    ON mr.patient_id = p.patient_id
INNER JOIN users u
    ON p.user_id = u.user_id
INNER JOIN medicines m
    ON mr.medicine_id = m.medicine_id;


-- 2.4 Retrieve medication schedules with patient details
SELECT
    u.full_name,
    m.medicine_name,
    ms.scheduled_time,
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


-- 2.5 Retrieve glucose readings with patient names
SELECT
    u.full_name,
    gr.glucose_level,
    gr.unit,
    gr.reading_type,
    gr.recorded_at
FROM glucose_readings gr
INNER JOIN patients p
    ON gr.patient_id = p.patient_id
INNER JOIN users u
    ON p.user_id = u.user_id;


-- 2.6 Retrieve blood pressure readings with patient names
SELECT
    u.full_name,
    bp.systolic_pressure,
    bp.diastolic_pressure,
    bp.pulse_rate,
    bp.recorded_at
FROM blood_pressure_readings bp
INNER JOIN patients p
    ON bp.patient_id = p.patient_id
INNER JOIN users u
    ON p.user_id = u.user_id;


-- 2.7 Retrieve medication logs with schedule and patient details
SELECT
    u.full_name,
    m.medicine_name,
    ms.scheduled_time,
    ml.scheduled_date,
    ml.dose_status,
    ml.actual_taken_at
FROM medication_logs ml
INNER JOIN medication_schedules ms
    ON ml.schedule_id = ms.schedule_id
INNER JOIN medication_records mr
    ON ms.medication_record_id = mr.medication_record_id
INNER JOIN patients p
    ON mr.patient_id = p.patient_id
INNER JOIN users u
    ON p.user_id = u.user_id
INNER JOIN medicines m
    ON mr.medicine_id = m.medicine_id;


/*What this section tests:
- Patient-to-user relationships.
- Patient-to-disease relationships.
- Patient-to-medication relationships.
- Medication-to-schedule relationships.
- Reading and medication-log relationships.*/



-- ============================================
-- 3. Database View Tests
-- ============================================

-- 3.1 Test patient profiles view
SELECT *
FROM v_patient_profiles;


-- 3.2 Test patient medications view
SELECT *
FROM v_patient_medications;


-- 3.3 Test medication schedule details view
SELECT *
FROM v_medication_schedule_details;


-- 3.4 Test patient disease details view
SELECT *
FROM v_patient_disease_details;

/*What this section tests: Whether all four views are accessible and return the expected combined information from their underlying tables.*/



-- ============================================
-- 4. Stored Procedure Tests
-- ============================================

-- 4.1 Test patient glucose history
CALL GetPatientGlucoseHistory(1);


-- 4.2 Test patient blood pressure history
CALL GetPatientBloodPressureHistory(2);


-- 4.3 Test patient medication records
CALL GetPatientMedicationRecords(1);


-- 4.4 Test patient medication schedules
CALL GetPatientMedicationSchedules(1);


-- 4.5 Test adding a glucose reading
-- Uses synthetic demo data
CALL AddGlucoseReading(
    1,
    120.00,
    'mg/dL',
    'fasting',
    '2026-12-04 08:00:00',
    'Synthetic test reading'
);


-- 4.6 Test adding a blood pressure reading
-- Uses synthetic demo data
CALL AddBloodPressureReading(
    2,
    125,
    82,
    75,
    '2026-12-04 09:00:00',
    'Synthetic test reading'
);
/*Important: The last two procedure calls insert new records when executed. We'll account for those during final testing and clean up test data if necessary.*/


-- ============================================
-- 5. Database Trigger Tests
-- ============================================

-- 5.1 Test medication insertion trigger
-- Expected: An admin activity log is generated.
-- NOTE: Inserts a new medication record.
INSERT INTO medication_records
(
    patient_id,
    medicine_id,
    dosage,
    frequency,
    route,
    start_date,
    medication_status
)
VALUES
(
    1,
    3,
    '10 mg',
    'Once daily',
    'Oral',
    '2026-12-04',
    'active'
);


-- 5.2 Test medication update trigger
-- Expected: An admin activity log is generated.
UPDATE medication_records
SET dosage = '500 mg'
WHERE medication_record_id = 1;


-- 5.3 Test medication log trigger
-- Expected: actual_taken_at is automatically populated
-- when dose_status is 'taken'.
INSERT INTO medication_logs
(
    schedule_id,
    scheduled_date,
    dose_status,
    actual_taken_at,
    notes
)
VALUES
(
    1,
    '2026-12-04',
    'taken',
    NULL,
    'Trigger testing'
);


-- 5.4 Test safety alert update trigger
-- Expected: resolved_at is automatically populated.
UPDATE safety_alerts
SET alert_status = 'resolved'
WHERE alert_id = 1;


-- 5.5 Test medication status update trigger
-- Expected: Associated medication schedules become inactive.
UPDATE medication_records
SET medication_status = 'completed'
WHERE medication_record_id = 1;


-- 5.6 Test safety alert insertion trigger
-- Expected: resolved_at is populated for a resolved alert.
-- NOTE: Inserts a new safety alert.
INSERT INTO safety_alerts
(
    patient_id,
    alert_type,
    severity,
    alert_message,
    alert_status
)
VALUES
(
    1,
    'general_warning',
    'low',
    'Synthetic trigger testing alert',
    'resolved'
);
/*Important: These are test operations, not read-only queries. Some modify existing demo records, and some insert new ones. We'll handle cleanup and verify the remaining three triggers separately during final testing.*/


-- 5.7 Test medication deletion trigger
-- Expected: An admin activity log is generated.

INSERT INTO medication_records
(
    patient_id,
    medicine_id,
    dosage,
    frequency,
    route,
    start_date,
    medication_status
)
VALUES
(
    1,
    3,
    '10 mg',
    'Once daily',
    'Oral',
    '2026-12-05',
    'active'
);

SET @test_medication_id = LAST_INSERT_ID();

DELETE FROM medication_records
WHERE medication_record_id = @test_medication_id;


-- 5.8 Test schedule insertion validation trigger
-- Expected: Inserting a schedule for a completed
-- medication should be rejected.

INSERT INTO medication_schedules
(
    medication_record_id,
    scheduled_time,
    instructions,
    is_active
)
VALUES
(
    1,
    '12:00:00',
    'Trigger testing',
    1
);


-- 5.9 Test schedule reactivation validation trigger
-- Expected: Reactivating a schedule belonging to
-- a completed medication should be rejected.

UPDATE medication_schedules
SET is_active = 1
WHERE schedule_id = 1;



-- ============================================
-- 6. Database Constraint Tests
/*Important: These five queries intentionally attempt invalid operations. They should produce database errors when 
tested. We will execute them individually or carefully during final validation so expected errors don't get confused 
with unexpected failures.*/
-- ============================================

-- 6.1 Test glucose CHECK constraint
-- Expected: Rejected because glucose_level must be greater than 0.
INSERT INTO glucose_readings
(
    patient_id,
    glucose_level,
    unit,
    reading_type,
    recorded_at
)
VALUES
(
    1,
    0,
    'mg/dL',
    'fasting',
    '2026-12-05 08:00:00'
);


-- 6.2 Test blood pressure CHECK constraint
-- Expected: Rejected because systolic_pressure must be greater than 0.
INSERT INTO blood_pressure_readings
(
    patient_id,
    systolic_pressure,
    diastolic_pressure,
    recorded_at
)
VALUES
(
    1,
    0,
    80,
    '2026-12-05 09:00:00'
);


-- 6.3 Test medication date CHECK constraint
-- Expected: Rejected because end_date cannot be earlier than start_date.
INSERT INTO medication_records
(
    patient_id,
    medicine_id,
    dosage,
    frequency,
    start_date,
    end_date
)
VALUES
(
    1,
    1,
    '500 mg',
    'Once daily',
    '2026-12-10',
    '2026-12-05'
);


-- 6.4 Test foreign key constraint
-- Expected: Rejected because patient_id 999999 does not exist.
INSERT INTO glucose_readings
(
    patient_id,
    glucose_level,
    unit,
    reading_type,
    recorded_at
)
VALUES
(
    999999,
    120,
    'mg/dL',
    'fasting',
    '2026-12-05 08:00:00'
);


-- 6.5 Test unique constraint
-- Expected: Rejected because patient 1 is already
-- associated with disease 1.
INSERT INTO patient_diseases
(
    patient_id,
    disease_id,
    diagnosis_date
)
VALUES
(
    1,
    1,
    '2026-12-05'
);




-- ============================================
-- 7. Index Performance Tests
/*What this section tests:
- Whether MySQL considers the composite indexes.
- Which index MySQL chooses.
- How many rows it estimates examining.
- Whether sorting may require additional work.*/
-- ============================================

-- 7.1 Test glucose readings composite index
EXPLAIN
SELECT
    reading_id,
    glucose_level,
    reading_type,
    recorded_at
FROM glucose_readings
WHERE patient_id = 1
ORDER BY recorded_at DESC;


-- 7.2 Test blood pressure composite index
EXPLAIN
SELECT
    reading_id,
    systolic_pressure,
    diastolic_pressure,
    recorded_at
FROM blood_pressure_readings
WHERE patient_id = 5
ORDER BY recorded_at DESC;


-- 7.3 Test medication records composite index
EXPLAIN
SELECT *
FROM medication_records
WHERE patient_id = 1
AND medication_status = 'active';


-- 7.4 Test medication schedules composite index
EXPLAIN
SELECT *
FROM medication_schedules
WHERE medication_record_id = 1
AND is_active = 1
ORDER BY scheduled_time;


-- 7.5 Test safety alerts composite index
EXPLAIN
SELECT *
FROM safety_alerts
WHERE patient_id = 1
AND alert_status = 'unread'
ORDER BY created_at DESC;



-- ============================================
-- 8. Final Database Verification
-- ============================================

-- 8.1 Verify total records in main tables
SELECT 'users' AS table_name, COUNT(*) AS total_records FROM users
UNION ALL
SELECT 'patients', COUNT(*) FROM patients
UNION ALL
SELECT 'diseases', COUNT(*) FROM diseases
UNION ALL
SELECT 'medicines', COUNT(*) FROM medicines
UNION ALL
SELECT 'patient_diseases', COUNT(*) FROM patient_diseases
UNION ALL
SELECT 'glucose_readings', COUNT(*) FROM glucose_readings
UNION ALL
SELECT 'blood_pressure_readings', COUNT(*) FROM blood_pressure_readings
UNION ALL
SELECT 'medication_records', COUNT(*) FROM medication_records
UNION ALL
SELECT 'medication_schedules', COUNT(*) FROM medication_schedules
UNION ALL
SELECT 'medication_logs', COUNT(*) FROM medication_logs
UNION ALL
SELECT 'health_reports', COUNT(*) FROM health_reports
UNION ALL
SELECT 'safety_alerts', COUNT(*) FROM safety_alerts
UNION ALL
SELECT 'admin_activity_logs', COUNT(*) FROM admin_activity_logs;


-- 8.2 Verify database views
SHOW FULL TABLES
WHERE Table_type = 'VIEW';


-- 8.3 Verify stored procedures
SHOW PROCEDURE STATUS
WHERE Db = 'chronic_care_db';


-- 8.4 Verify database triggers
SHOW TRIGGERS FROM chronic_care_db;


-- 8.5 Verify indexes
SHOW INDEX FROM glucose_readings;
SHOW INDEX FROM blood_pressure_readings;
SHOW INDEX FROM medication_records;
SHOW INDEX FROM medication_schedules;
SHOW INDEX FROM safety_alerts;



