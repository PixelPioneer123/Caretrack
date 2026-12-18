CareTrack Admin Login Update

This update adds a dedicated Admin Login page and connects it to the existing admin dashboard.
It reuses the existing POST /api/patients/login endpoint and existing JWT authentication.
No database migration or backend code change is required for this update.

How to apply:
1. Make a backup of your current project.
2. Extract this ZIP into your project root (the folder containing frontend/).
3. Allow the extracted files to overwrite the matching files.
4. In a terminal:
   cd frontend
   npm install
   npm run dev
5. Start your backend in a separate terminal:
   cd backend
   npm run dev

URLs:
- Patient login: http://localhost:5173/login
- Admin login:   http://localhost:5173/admin/login
- Admin home:    http://localhost:5173/admin

Login behavior:
- Patient login accepts patient-role accounts only.
- Admin login accepts admin-role accounts only.
- Both use the same existing backend login endpoint.
- Admin pages remain protected by the existing backend authenticateToken + authorizeRole("admin") middleware.

Note:
The project ZIP provided for review had a frontend dependency bundle that could not be built in this environment because the platform-specific Vite/Rolldown native binding was missing. Run npm install in your own frontend folder before testing/building.
