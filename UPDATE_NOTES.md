# CareTrack update – how to apply

1. Unzip this package over your project (same folder structure).
2. Run the database scripts IN ORDER (skip any you already ran; all are safe to re-run):
   - `database/10_conditions_and_medication_update.sql`
   - `database/11_health_profile.sql`
   - `database/12_hba1c.sql`   (HbA1c monitoring table)
   - `database/13_drug_interaction_source.sql`   (source / reviewed-by columns for interaction rules)
   - optional: `database/08_create_indexes.sql` (now safe to re-run)
   In the `mysql>` prompt:  `source C:/temp/11_health_profile.sql`   (forward slashes, no quotes)
3. Backend:  `cd backend` then `npm start`  (no new packages needed)
4. Frontend: `cd frontend` then `npm run dev`
5. Optional – bigger medicine list from the public NIH RxClass API (needs internet, run once):
   `cd backend` then `npm run import-medicines`   (add `-- --dry-run` to preview)

Demo logins (password for all: `Admin@12345`): admin@example.com, aarav@example.com, sita@example.com ...
Change these passwords before any real use.

## What is new
- Health profile questionnaire (4 steps, skippable) shown after the first login; editable later from "Health history".
- Diabetes types: Type 1 / Type 2 / Gestational / Not sure. Diagnosis date, who diagnosed, years-with-condition (calculated).
- Previous readings go into the normal glucose / blood pressure history; current and stopped medicines go into medication records.
- Medicine list: more standard medicines + optional public-API import.
- Medication alarms: pop-up + sound (+ browser notification) while the site is open, Snooze/Taken/Skip; "Add to phone calendar" (.ics) for alarms when the site is closed.
- Dashboard / sidebar adapt to the patient's conditions.

## Verified drug-interaction data (DDInter)
1. Download the DDInter CSV files (see `backend/data/ddinter/README.txt`) into `backend/data/ddinter/`.
2. `cd backend` then `npm run import-ddinter -- --dry-run` (preview), then `npm run import-ddinter`.
   Options: `--min-severity minor|moderate|major` (default moderate), `--remove-unsourced`, `--dir <folder>`.
3. Only pairs where both medicines are in your `medicines` table are imported. Each rule stores its source.
4. Have a pharmacist/doctor review the rules and record it in `reviewed_by` / `reviewed_at`; reviewed rules are never overwritten.
5. DDInter is CC BY-NC-SA 4.0: non-commercial use, credit it in your report.

## HbA1c monitoring (patients with diabetes only)
- New "HbA1c" page: add / edit / delete laboratory results (value, date, lab name, notes, when the next test is due).
- Latest vs previous result, change in percentage points, estimated average glucose (eAG = 28.7 x HbA1c - 46.7 mg/dL), trend chart with a 7% general-target line.
- Next-test reminder: banner on the HbA1c page + dashboard card when a test is due soon or overdue (uses the interval the patient enters, e.g. 3 or 6 months).
- Also on the dashboard and Health Trends pages, in the PDF report, and as an optional question in the health-profile questionnaire.
- Not available to patients without diabetes (page hidden, API returns 403). No medicine advice is given.

## Bugs fixed
- "Patient not found" everywhere (route order).
- Registration failing on blank optional fields; profile page refusing to save with blank optional fields.
- Server-side validation for name, email, password (8+), phone, date of birth, gender, blood group.
- Demo accounts could never log in (non-bcrypt password hashes).
- 02_create_tables.sql failed from the command line; 08_create_indexes.sql failed on re-run.
- A medicine added today no longer shows earlier doses of the same day as "missed".
- Invalid JSON / unknown URL now return a clean JSON error instead of an HTML page.
