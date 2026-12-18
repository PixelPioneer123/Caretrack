import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { Activity, ArrowRight, Eye, EyeOff, HeartPulse, LockKeyhole, Mail } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../services/api";

export default function Login() {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(params.get("expired") ? "Your session has expired. Please sign in again." : "");

  if (isAuthenticated) return <Navigate to={user?.role === "admin" ? "/admin" : "/dashboard"} replace/>;
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault(); setError(""); setLoading(true);
    try {
      const account = await login(form.email.trim(), form.password, "patient");
      navigate(account.role === "admin" ? "/admin" : "/dashboard", { replace: true });
    } catch (err) { setError(getErrorMessage(err, "Unable to sign in.")); }
    finally { setLoading(false); }
  };

  return <div className="auth-page">
    <section className="auth-aside"><div className="auth-brand"><div className="brand-mark"><HeartPulse size={23}/></div><strong>CareTrack</strong></div><div className="auth-message"><span className="eyebrow">CHRONIC CARE MANAGEMENT</span><h1>Better visibility.<br/>More informed care.</h1><p>A secure space to record health readings, follow medication schedules, and understand changes over time.</p><div className="auth-feature"><Activity size={18}/><span>Keep your health information organised in one place.</span></div></div><div className="auth-aside-foot">Designed for personal health tracking and continuity of care.</div></section>
    <section className="auth-main"><div className="auth-card"><div className="auth-mobile-brand"><div className="brand-mark"><HeartPulse size={22}/></div><strong>CareTrack</strong></div><span className="eyebrow">WELCOME BACK</span><h2>Sign in to your account</h2><p className="auth-subtitle">Enter your credentials to access your workspace.</p>
      {error && <div className="form-alert">{error}</div>}
      <form onSubmit={submit} className="form-stack">
        <label className="field"><span>Email address</span><div className="input-icon"><Mail size={17}/><input name="email" type="email" autoComplete="username" value={form.email} onChange={change} placeholder="you@example.com" required/></div></label>
        <label className="field"><span>Password</span><div className="input-icon"><LockKeyhole size={17}/><input name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" value={form.password} onChange={change} placeholder="Enter your password" required/><button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></label>
        <button className="btn btn-primary btn-full" disabled={loading}>{loading ? "Signing in…" : "Sign in"} <ArrowRight size={17}/></button>
      </form>
      <div className="auth-bottom">New to CareTrack? <Link to="/register">Create a patient account</Link></div>
      <div className="auth-bottom auth-admin-link">Administrator? <Link to="/admin/login">Sign in to Admin Portal</Link></div>
      <div className="auth-security"><LockKeyhole size={14}/> Your connection is protected by account authentication.</div>
    </div></section>
  </div>;
}
