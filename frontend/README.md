# CareTrack frontend

React + Vite frontend for the Chronic Care Management System.

## Setup
1. Copy `.env.example` to `.env` and set `VITE_API_URL=http://localhost:5000/api`.
2. Run `npm install`.
3. Run `npm run dev`.
4. For a production build, run `npm run build`.

## Backend requirement
The frontend uses the existing patient and medical-record APIs. It also requires the authenticated `GET /api/patients/me` endpoint added in this update so a patient can securely resolve their own patient ID from their JWT identity.

The patient workspace supports profile updates, glucose and blood-pressure entries, medication record viewing, daily medication reminders and dose logging, health trends, safety alerts, and on-demand PDF reports.

The admin workspace supports aggregate overview, patient account directory/deactivation, activity metadata, and aggregate system counts. Admins are not given access to individual patient clinical records.

## Security notes
- Never commit `.env` files or JWTs.
- The browser stores the JWT in localStorage in this student-project implementation. A production deployment should consider HttpOnly secure cookies and HTTPS.
- Use a strong private `JWT_SECRET` and change demo credentials before deployment.
