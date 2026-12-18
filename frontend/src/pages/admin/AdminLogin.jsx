import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import {
  Activity, ArrowRight, Eye, EyeOff, HeartPulse, LockKeyhole, Mail, ShieldCheck
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../services/api";

export default function AdminLogin() {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(
    params.get("expired") ? "Your session has expired. Please sign in again." : ""
  );

  if (isAuthenticated) {
    return <Navigate to={user?.role === "admin" ? "/admin" : "/dashboard"} replace />;
  }

  const change = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const account = await login(form.email.trim(), form.password, "admin");
      navigate(account.role === "admin" ? "/admin" : "/dashboard", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Unable to sign in to the administration portal."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page admin-auth-page">
      <section className="auth-aside">
        <div className="auth-brand">
          <div className="brand-mark"><HeartPulse size={23} /></div>
          <strong>CareTrack</strong>
        </div>
        <div className="auth-message">
          <span className="eyebrow">CARETRACK ADMINISTRATION</span>
          <h1>Manage the system.<br />Support better care.</h1>
          <p>Access account administration and system-level information through a protected workspace.</p>
          <div className="auth-feature"><ShieldCheck size={18} /><span>Administrator access is restricted to authorized accounts.</span></div>
          <div className="auth-feature"><Activity size={18} /><span>Patient clinical information remains private.</span></div>
        </div>
        <div className="auth-aside-foot">CareTrack Chronic Care Management System</div>
      </section>

      <section className="auth-main">
        <div className="auth-card">
          <div className="auth-mobile-brand">
            <div className="brand-mark"><HeartPulse size={22} /></div>
            <strong>CareTrack</strong>
          </div>
          <span className="eyebrow">ADMINISTRATOR ACCESS</span>
          <h2>Admin sign in</h2>
          <p className="auth-subtitle">Sign in with your authorized administrator account.</p>

          {error && <div className="form-alert" role="alert">{error}</div>}

          <form onSubmit={submit} className="form-stack">
            <label className="field">
              <span>Administrator email</span>
              <div className="input-icon">
                <Mail size={17} />
                <input
                  name="email"
                  type="email"
                  autoComplete="username"
                  value={form.email}
                  onChange={change}
                  placeholder="admin@example.com"
                  required
                />
              </div>
            </label>

            <label className="field">
              <span>Password</span>
              <div className="input-icon">
                <LockKeyhole size={17} />
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={form.password}
                  onChange={change}
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>

            <button className="btn btn-primary btn-full" disabled={loading}>
              {loading ? "Verifying access…" : "Sign in to Admin Portal"}
              <ArrowRight size={17} />
            </button>
          </form>

          <div className="auth-bottom">
            Patient? <Link to="/login">Return to patient login</Link>
          </div>
          <div className="auth-security">
            <ShieldCheck size={14} /> Protected administrator access
          </div>
        </div>
      </section>
    </div>
  );
}
