-- ============================================================
-- 13. Source tracking for drug interactions
-- Every rule should say where it came from and whether a person reviewed it.
-- Run AFTER 12. Safe to run more than once.
-- ============================================================
USE chronic_care_db;

SET @c = (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA='chronic_care_db' AND TABLE_NAME='drug_interactions' AND COLUMN_NAME='source');
SET @s = IF(@c = 0, "ALTER TABLE drug_interactions ADD COLUMN source VARCHAR(100) NULL COMMENT 'Where this rule came from, e.g. DDInter 2.0'", "SELECT 'source exists' AS info");
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

SET @c = (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA='chronic_care_db' AND TABLE_NAME='drug_interactions' AND COLUMN_NAME='reviewed_by');
SET @s = IF(@c = 0, "ALTER TABLE drug_interactions ADD COLUMN reviewed_by VARCHAR(150) NULL COMMENT 'Pharmacist / doctor who checked this rule'", "SELECT 'reviewed_by exists' AS info");
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

SET @c = (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA='chronic_care_db' AND TABLE_NAME='drug_interactions' AND COLUMN_NAME='reviewed_at');
SET @s = IF(@c = 0, "ALTER TABLE drug_interactions ADD COLUMN reviewed_at DATE NULL", "SELECT 'reviewed_at exists' AS info");
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

-- The two demo rules added in script 10 were written by hand, not taken from a source.
UPDATE drug_interactions
SET source = 'Demo data (hand-written, not reviewed)'
WHERE source IS NULL
  AND description IN (
    'Glimepiride combined with insulin may increase the risk of low blood glucose.',
    'Losartan and Telmisartan are both angiotensin receptor blockers; taking them together is generally not recommended.');
