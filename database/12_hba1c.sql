-- ============================================================
-- 12. HbA1c monitoring (laboratory test results for patients with diabetes)
-- Run AFTER 10 and 11. Safe to run more than once.
-- ============================================================
USE chronic_care_db;

CREATE TABLE IF NOT EXISTS hba1c_records (
    hba1c_id         INT NOT NULL AUTO_INCREMENT,
    patient_id       INT NOT NULL,
    hba1c_value      DECIMAL(4,2) NOT NULL COMMENT 'HbA1c result in % (NGSP/DCCT units)',
    test_date        DATE NOT NULL,
    lab_name         VARCHAR(150) NULL,
    next_test_months TINYINT NULL COMMENT 'Months until the next test, as advised by the clinician',
    notes            TEXT NULL,
    created_at       TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (hba1c_id),
    KEY idx_hba1c_patient_date (patient_id, test_date),
    CONSTRAINT fk_hba1c_patient FOREIGN KEY (patient_id)
        REFERENCES patients (patient_id) ON DELETE CASCADE,
    CONSTRAINT chk_hba1c_value CHECK (hba1c_value BETWEEN 3.00 AND 20.00),
    CONSTRAINT chk_hba1c_next_months CHECK (next_test_months IS NULL OR next_test_months BETWEEN 1 AND 12)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
