import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/layout/ProtectedRoute";
import AppLayout from "./components/layout/AppLayout";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import Dashboard from "./pages/patient/Dashboard";
import Profile from "./pages/patient/Profile";
import HealthProfile from "./pages/patient/HealthProfile";
import Hba1c from "./pages/patient/Hba1c";
import GlucoseReadings from "./pages/patient/GlucoseReadings";
import BloodPressure from "./pages/patient/BloodPressure";
import MedicationReminders from "./pages/patient/MedicationReminders";
import Medications from "./pages/patient/Medications";
import HealthTrends from "./pages/patient/HealthTrends";
import HealthReports from "./pages/patient/HealthReports";
import SafetyAlerts from "./pages/patient/SafetyAlerts";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminPatients from "./pages/admin/AdminPatients";
import AdminActivity from "./pages/admin/AdminActivity";
import AdminSystem from "./pages/admin/AdminSystem";

function HomeRedirect() {
  const { isAuthenticated, user } = useAuth();
  return <Navigate to={isAuthenticated ? (user?.role === "admin" ? "/admin" : "/dashboard") : "/login"} replace/>;
}

function RoutedApp() {
  return <Routes>
    <Route path="/login" element={<Login/>}/>
    <Route path="/register" element={<Register/>}/>
    <Route element={<ProtectedRoute/>}>
      <Route element={<AppLayout/>}>
        <Route element={<ProtectedRoute role="patient"/>}>
          <Route path="/dashboard" element={<Dashboard/>}/>
          <Route path="/profile" element={<Profile/>}/>
          <Route path="/health-profile" element={<HealthProfile/>}/>
          <Route path="/hba1c" element={<Hba1c/>}/>
          <Route path="/glucose" element={<GlucoseReadings/>}/>
          <Route path="/blood-pressure" element={<BloodPressure/>}/>
          <Route path="/medications" element={<Medications/>}/>
          <Route path="/reminders" element={<MedicationReminders/>}/>
          <Route path="/trends" element={<HealthTrends/>}/>
          <Route path="/alerts" element={<SafetyAlerts/>}/>
          <Route path="/reports" element={<HealthReports/>}/>
        </Route>
        <Route element={<ProtectedRoute role="admin"/>}>
          <Route path="/admin" element={<AdminDashboard/>}/>
          <Route path="/admin/patients" element={<AdminPatients/>}/>
          <Route path="/admin/activity" element={<AdminActivity/>}/>
          <Route path="/admin/system" element={<AdminSystem/>}/>
        </Route>
      </Route>
    </Route>
    <Route path="*" element={<HomeRedirect/>}/>
  </Routes>;
}
export default function App() { return <BrowserRouter><RoutedApp/></BrowserRouter>; }
