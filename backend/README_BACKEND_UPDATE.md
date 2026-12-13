# Chronic Care Management System – Backend Update

## What changed

### Privacy and authorization
- Medical-record endpoints now allow **only the patient who owns the record**. Admins receive HTTP 403.
- This applies to glucose readings, blood-pressure readings, medication records, medication schedules, medication logs, health reports, safety alerts, and adding glucose/BP readings.
- Patients can only submit readings for their own patient ID.
- Patients can acknowledge their own safety alerts as `read` or `unread`. The API does not let patients or admins mark a clinical alert as `resolved`.
- The manual admin endpoint for creating patient safety alerts has been removed. An alert should be created by a validated application rule/workflow, not by an administrator manually entering clinical advice.
- The admin patient directory returns only account-management fields. It does not return date of birth, gender, blood group, or address.
- Patients can update their own profile. Admins cannot edit a patient's personal profile through the profile-update endpoint. Admins can deactivate an account.
- JWT authentication now checks the user's current account status and role in MySQL on every request. Deactivated users are blocked immediately, and a stale JWT role is not trusted.

### Admin dashboard
All endpoints require a valid active admin account:
- `GET /api/admin/dashboard/overview`
- `GET /api/admin/dashboard/users`
- `GET /api/admin/dashboard/recent-registrations?limit=10`
- `GET /api/admin/dashboard/activity-logs?limit=20`
- `GET /api/admin/dashboard/system-summary`

The system summary contains aggregate counts only. It never returns individual medical records. Activity-log output is restricted to recognized operational columns and excludes free-text descriptions/payloads which could contain patient information. If the existing activity-log table has a different schema, the endpoint returns `available: false` rather than guessing its columns.

## Setup

1. Back up your existing `backend` folder.
2. Replace the source files with the files in this updated backend folder.
3. Keep your existing local `.env` file; it is intentionally not included in this package.
4. Do not copy `node_modules` from this archive. From the backend folder run:
   ```bash
   npm install
   ```
5. Start the server:
   ```bash
   npm run dev
   ```

Keep your existing database and SQL objects. This update does not require dropping or recreating the database, and it does not require re-running the index creation script.

## API authorization test matrix

Use a patient token belonging to Patient A, a second patient token belonging to Patient B, and an admin token.

| Test | Expected |
|---|---:|
| Patient A reads Patient A glucose/BP/medication/schedule/log/report/alert endpoints | 200 |
| Patient A adds a glucose or BP reading for Patient A | 201 |
| Patient A reads or adds records using Patient B's patient ID | 403 |
| Admin calls any patient medical-record endpoint | 403 |
| Admin calls the manual safety-alert creation endpoint | 404 (route removed) |
| Admin tries to change a safety-alert status | 403 |
| Patient A changes Patient A alert status to `read` | 200 |
| Patient A changes Patient A alert status to `resolved` | 400 |
| Patient A updates Patient B profile | 403 |
| Patient updates own profile | 200 |
| Admin lists patient accounts | 200, account fields only |
| Admin deactivates an account | 200 |
| Deactivated user's existing token calls any protected endpoint | 401 |
| Patient calls admin dashboard endpoints | 403 |
| Admin calls dashboard endpoints | 200 |
| Missing/invalid/expired token calls protected endpoint | 401 |

For the admin dashboard, confirm that the overview and system summary contain counts only. Confirm that no glucose values, blood-pressure values, medication names/dosages, report descriptions, or alert messages are returned.

## Important validation limitation

The uploaded archive did not contain the database SQL scripts or a live database connection. All JavaScript files passed `node --check`, which verifies syntax only. The SQL queries and authorization behavior still need to be exercised against your local MySQL database and Postman using the test matrix above. In particular, check whether your `admin_activity_logs` column names match one of the recognized safe operational fields; the endpoint reports whether it could read the log table.

## Added patient features

### 1. Medication reminders and dose logging

- `GET /api/medical-records/patients/:patientId/medication-reminders`
  - Returns today's active schedules in `Asia/Kathmandu` time.
  - Includes only schedules whose medication is active and within its prescription start/end dates.
  - Status is `upcoming` before the scheduled time, `due` at the scheduled time and for the next 30 minutes, and `missed` after that grace period when no log exists.
  - Existing `taken`, `missed`, or `skipped` log statuses take precedence.
  - A derived missed status is not automatically inserted into `medication_logs`.
- `POST /api/medical-records/patients/:patientId/medication-schedules/:scheduleId/log`
  - Patient-owned endpoint to record a dose as `taken` or `skipped`.
  - For `taken`, the server records the current Nepal date/time in `actual_taken_at`.
  - Only one dose log per schedule per day is allowed by the existing unique key. A duplicate returns HTTP 409.
  - Example JSON body:
    ```json
    { "dose_status": "taken", "notes": "Taken after breakfast." }
    ```
    or
    ```json
    { "dose_status": "skipped", "notes": "Patient recorded this dose as skipped." }
    ```

The 30-minute grace period is a configurable project rule, not a medical recommendation. The endpoint supplies reminder data; actual push/browser notifications and scheduled polling need frontend integration.

### 2. Glucose and blood-pressure trends

- `GET /api/medical-records/patients/:patientId/health-trends?period=week`
- `GET /api/medical-records/patients/:patientId/health-trends?period=month`
- `week` covers the current date and previous 6 days; `month` covers the current date and previous 29 days.
- Response includes daily aggregates and period summaries. Glucose values are grouped by unit (`mg/dL` and `mmol/L` are never averaged together).
- These are descriptive tracking statistics, not diagnosis or clinical interpretation.

### 3. Downloadable PDF health summary

- `GET /api/medical-records/patients/:patientId/health-report.pdf`
- Generates a PDF on demand for the current date and previous 29 days.
- Includes patient name/ID, report period, glucose summary and recent readings, blood-pressure summary and recent readings, current active medications, and recorded medication-log counts/details.
- The PDF is streamed directly; no report file or new database table is created.
- Uses a small built-in PDF writer, so no additional npm dependency is required. The standard PDF Helvetica font is used; unsupported non-Latin characters are displayed as `?`.

### Feature test matrix

Use an active patient token and that patient's own `patient_id`.

| Request | Expected |
|---|---:|
| GET medication reminders for own patient ID | 200 |
| GET medication reminders for another patient's ID | 403 |
| GET medication reminders with admin token | 403 |
| POST a `taken` or `skipped` dose for own active schedule | 201 |
| POST a second log for the same schedule on the same day | 409 |
| POST a log for another patient's schedule | 404 |
| POST a status other than `taken` or `skipped` | 400 |
| GET health trends with `period=week` | 200 |
| GET health trends with `period=month` | 200 |
| GET health trends with an invalid period | 400 |
| GET health trends for another patient or with admin token | 403 |
| GET own PDF health report | 200, `application/pdf` |
| GET another patient's PDF or use admin token | 403 |
| Call any new endpoint without a valid token | 401 |

For the PDF request in Postman, use **Send and Download** (or save the response body as a `.pdf` file) rather than viewing the response as JSON.
