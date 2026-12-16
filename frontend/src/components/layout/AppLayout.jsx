import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { Activity, Bell, ChevronDown, ClipboardList, FileText, HeartPulse, LayoutDashboard, LogOut, Menu, UserPlus, Pill, Settings, ShieldAlert, Users, UserRound, X, Droplet, Gauge } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useEffect, useRef, useState } from "react";
import { conditionLabels } from "../common/UI";
import ReminderAlarm from "../patient/ReminderAlarm";
import { FlaskConical } from "lucide-react";

const patientLinks = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/glucose", label: "Glucose readings", icon: Droplet },
  { to: "/hba1c", label: "HbA1c", icon: FlaskConical },
  { to: "/blood-pressure", label: "Blood pressure", icon: Gauge },
  { to: "/medications", label: "Medications", icon: Pill },
  { to: "/reminders", label: "Medication reminders", icon: Bell },
  { to: "/trends", label: "Health trends", icon: Activity },
  { to: "/alerts", label: "Safety alerts", icon: ShieldAlert },
  { to: "/reports", label: "Health reports", icon: FileText },
  { to: "/health-profile", label: "Health history", icon: ClipboardList },
  { to: "/profile", label: "My profile", icon: UserRound },
];
const adminLinks = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard },
  { to: "/admin/patients", label: "Patients", icon: Users },
  { to: "/admin/activity", label: "Activity logs", icon: ClipboardList },
  { to: "/admin/system", label: "System summary", icon: Settings },
];

export default function AppLayout() {
  const { user, profile, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const isAdmin = user?.role === "admin";

  // Only show glucose / blood-pressure pages for the conditions the patient has.
  // (If no condition is recorded yet, show both.)
  const c = profile?.conditions;
  const hasAnyCondition = Boolean(c && (c.has_diabetes || c.has_hypertension));
  const links = isAdmin ? adminLinks : patientLinks.filter((l) => {
    // HbA1c monitoring is only for patients diagnosed with diabetes
    if (l.to === "/hba1c") return Boolean(c?.has_diabetes);
    if (!hasAnyCondition) return true;
    if (l.to === "/glucose") return c.has_diabetes;
    if (l.to === "/blood-pressure") return c.has_hypertension;
    return true;
  });

  // Close the account menu on outside click / Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setMenuOpen(false); };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onClick); document.removeEventListener("keydown", onKey); };
  }, [menuOpen]);
  const close = () => setMobileOpen(false);
  const signOut = () => { setMenuOpen(false); logout(); navigate("/login", { replace: true }); };
  // "Add another account": sign out of this one and open the registration page
  const addAnotherAccount = () => { setMenuOpen(false); logout(); navigate("/register", { replace: true }); };
  const labels = conditionLabels(c);

  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
      <div className="brand"><div className="brand-mark"><HeartPulse size={22}/></div><div><strong>CareTrack</strong><span>Chronic care system</span></div><button className="mobile-close icon-button" onClick={close} aria-label="Close navigation"><X size={18}/></button></div>
      <div className="nav-caption">WORKSPACE</div>
      <nav className="side-nav">
        {links.map(({to,label,icon:Icon}) => <NavLink key={to} to={to} end onClick={close} className={({isActive}) => `nav-link ${isActive ? "active" : ""}`}><Icon size={18}/><span>{label}</span></NavLink>)}
      </nav>
      <div className="sidebar-bottom"><div className="privacy-note"><ShieldAlert size={16}/><span>Health information is private and accessible only to the owning patient.</span></div><button className="nav-link logout-link" onClick={signOut}><LogOut size={18}/><span>Sign out</span></button></div>
    </aside>
    {mobileOpen && <button className="mobile-backdrop" onClick={close} aria-label="Close menu"/>}
    <main className="main-area">
      <header className="topbar"><button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20}/></button><div className="breadcrumb">CareTrack <span>/</span> {isAdmin ? "Administration" : "Patient workspace"}</div><div className="account-menu" ref={menuRef}>
        <button type="button" className="top-user" onClick={() => setMenuOpen((o) => !o)} aria-haspopup="menu" aria-expanded={menuOpen}>
          <div className="avatar">{(user?.full_name || "U").slice(0,1).toUpperCase()}</div>
          <div><strong>{user?.full_name || "User"}</strong><span>{isAdmin ? "Administrator" : "Patient"}</span></div>
          <ChevronDown size={15} className={menuOpen ? "chevron-open" : ""}/>
        </button>
        {menuOpen && <div className="account-dropdown" role="menu">
          <div className="account-summary">
            <div className="avatar avatar-lg">{(user?.full_name || "U").slice(0,1).toUpperCase()}</div>
            <div><strong>{user?.full_name}</strong><span>{user?.email}</span></div>
          </div>
          {!isAdmin && <dl className="account-details">
            {profile?.phone && <div><dt>Phone</dt><dd>{profile.phone}</dd></div>}
            {profile?.blood_group && <div><dt>Blood group</dt><dd>{profile.blood_group}</dd></div>}
            <div><dt>Conditions</dt><dd>{labels.length ? labels.map((l) => <span className="chip" key={l}>{l}</span>) : "Not set"}</dd></div>
          </dl>}
          {isAdmin && <dl className="account-details"><div><dt>Role</dt><dd>Administrator</dd></div></dl>}
          <div className="account-actions">
            {!isAdmin && <Link to="/profile" role="menuitem" onClick={() => setMenuOpen(false)}><UserRound size={16}/> View / edit profile</Link>}
            <button type="button" role="menuitem" onClick={addAnotherAccount}><UserPlus size={16}/> Add another account</button>
            <button type="button" role="menuitem" className="danger" onClick={signOut}><LogOut size={16}/> Sign out</button>
          </div>
        </div>}
      </div>
      </header>
      <div className="content-wrap"><Outlet/></div>
      {!isAdmin && <ReminderAlarm/>}
      <footer className="app-footer">CareTrack Chronic Care Management System <span>•</span> For personal health tracking, not a diagnostic tool.</footer>
    </main>
  </div>;
}
