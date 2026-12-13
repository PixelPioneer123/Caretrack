-- ============================================
-- Chronic Care Management System
-- Stored Procedures
-- there are 6 procedure in this file 
-- ============================================

USE chronic_care_db;

DELIMITER $$

-- Stored procedures will be added below.



/* Why do we use DELIMITER $$?
Normally, MySQL treats a semicolon (;) as the end of a SQL statement.

But a stored procedure can contain multiple SQL statements, each ending in a semicolon.

DELIMITER $$ temporarily tells MySQL to recognize $$ as the end of the entire procedure definition.

At the end, DELIMITER ; restores the normal delimiter.*/



-- ============================================
-- 1. Get Patient Glucose History
/*Its purpose is to retrieve glucose readings for a particular patient, showing:
- Reading ID
- Patient ID
- Glucose level
- Measurement unit
- Reading type
- Date and time
- Notes
Add this below the header and above DELIMITER ;:*/
-- ============================================

DROP PROCEDURE IF EXISTS GetPatientGlucoseHistory$$

CREATE PROCEDURE GetPatientGlucoseHistory(
    IN p_patient_id INT
)
BEGIN
    SELECT
        reading_id,
        patient_id,
        glucose_level,
        unit,
        reading_type,
        recorded_at,
        notes
    FROM glucose_readings
    WHERE patient_id = p_patient_id
    ORDER BY recorded_at DESC;
END$$


/*What does IN p_patient_id INT mean?

It means the procedure accepts a patient ID as input.

For example:
CALL GetPatientGlucoseHistory(1);


This retrieves glucose readings belonging to patient ID 1 (Aarav).*/



-- ============================================
-- 2. Get Patient Blood Pressure History
-- ============================================

DROP PROCEDURE IF EXISTS GetPatientBloodPressureHistory$$

CREATE PROCEDURE GetPatientBloodPressureHistory(
    IN p_patient_id INT
)
BEGIN
    SELECT
        reading_id,
        patient_id,
        systolic_pressure,
        diastolic_pressure,
        pulse_rate,
        recorded_at,
        notes
    FROM blood_pressure_readings
    WHERE patient_id = p_patient_id
    ORDER BY recorded_at DESC;
END$$


/*What it does: When given a patient's ID, it retrieves their blood
 pressure history, showing systolic pressure, diastolic pressure,
  pulse rate, and recording date, with the newest reading first.*/


-- ============================================
-- 3. Get Patient Medication Records
-- ============================================

DROP PROCEDURE IF EXISTS GetPatientMedicationRecords$$

CREATE PROCEDURE GetPatientMedicationRecords(
    IN p_patient_id INT
)
BEGIN
    SELECT
        mr.medication_record_id,
        mr.patient_id,
        m.medicine_name,
        m.generic_name,
        mr.dosage,
        mr.frequency,
        mr.route,
        mr.start_date,
        mr.end_date,
        mr.prescribed_by,
        mr.instructions,
        mr.medication_status
    FROM medication_records mr
    INNER JOIN medicines m
        ON mr.medicine_id = m.medicine_id
    WHERE mr.patient_id = p_patient_id
    ORDER BY mr.start_date DESC;
END$$
/*What it does: Retrieves a patient's medication records along with 
medicine names and details. It displays the most recently started 
medications first.*/


-- ============================================
-- 4. Get Patient Medication Schedules
-- ============================================

DROP PROCEDURE IF EXISTS GetPatientMedicationSchedules$$

CREATE PROCEDURE GetPatientMedicationSchedules(
    IN p_patient_id INT
)
BEGIN
    SELECT
        ms.schedule_id,
        mr.medication_record_id,
        p.patient_id,
        u.full_name,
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
        ON mr.medicine_id = m.medicine_id
    WHERE p.patient_id = p_patient_id
    ORDER BY ms.scheduled_time ASC;
END$$

/*What it does: Retrieves all medication schedules for a patient, 
including medicine name, dosage, frequency, and scheduled time. */

-- ============================================
-- 5. Add Glucose Reading
-- ============================================

DROP PROCEDURE IF EXISTS AddGlucoseReading$$

CREATE PROCEDURE AddGlucoseReading(
    IN p_patient_id INT,
    IN p_glucose_level DECIMAL(6,2),
    IN p_unit VARCHAR(10),
    IN p_reading_type VARCHAR(20),
    IN p_recorded_at DATETIME,
    IN p_notes TEXT
)
BEGIN
    INSERT INTO glucose_readings (
        patient_id,
        glucose_level,
        unit,
        reading_type,
        recorded_at,
        notes
    )
    VALUES (
        p_patient_id,
        p_glucose_level,
        p_unit,
        p_reading_type,
        p_recorded_at,
        p_notes
    );
END$$

/*What it does: Accepts a patient's ID, glucose level, unit,
 reading type, date/time, and notes, then saves the reading in 
 glucose_readings.
The database's foreign key, ENUM, and CHECK constraints will still apply when this procedure inserts data.*/

-- ============================================
-- 6. Add Blood Pressure Reading
-- ============================================

DROP PROCEDURE IF EXISTS AddBloodPressureReading$$

CREATE PROCEDURE AddBloodPressureReading(
    IN p_patient_id INT,
    IN p_systolic_pressure SMALLINT UNSIGNED,
    IN p_diastolic_pressure SMALLINT UNSIGNED,
    IN p_pulse_rate SMALLINT UNSIGNED,
    IN p_recorded_at DATETIME,
    IN p_notes TEXT
)
BEGIN
    INSERT INTO blood_pressure_readings (
        patient_id,
        systolic_pressure,
        diastolic_pressure,
        pulse_rate,
        recorded_at,
        notes
    )
    VALUES (
        p_patient_id,
        p_systolic_pressure,
        p_diastolic_pressure,
        p_pulse_rate,
        p_recorded_at,
        p_notes
    );
END$$

/*


What it does: Accepts a patient's blood pressure and pulse reading details, then inserts them into blood_pressure_readings.*/
