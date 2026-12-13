import { LoaderCircle, AlertCircle, Inbox, Droplet, Gauge } from "lucide-react";

export function PageHeader({ title, subtitle, action }) {
  return <div className="page-header"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{action && <div className="page-header-action">{action}</div>}</div>;
}
export function Card({ title, subtitle, action, children, className = "" }) {
  return <section className={`card ${className}`}><div className="card-head">{(title || subtitle) && <div>{title && <h2>{title}</h2>}{subtitle && <p>{subtitle}</p>}</div>}{action}</div>{children}</section>;
}
export function StatCard({ label, value, detail, icon: Icon, tone = "blue" }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}>{Icon && <Icon size={19}/>}</div><div className="stat-copy"><span>{label}</span><strong>{value ?? "—"}</strong>{detail && <small>{detail}</small>}</div></div>;
}
export function StatusBadge({ value }) {
  const key = String(value || "unknown").toLowerCase().replaceAll(" ", "_");
  return <span className={`status-badge ${key}`}>{String(value || "Unknown").replaceAll("_", " ")}</span>;
}
export function Loading({ label = "Loading data…" }) {
  return <div className="state-box"><LoaderCircle className="spin" size={22}/><span>{label}</span></div>;
}
export function ErrorState({ message, onRetry }) {
  return <div className="state-box error-state"><AlertCircle size={22}/><span>{message}</span>{onRetry && <button className="btn btn-secondary btn-sm" onClick={onRetry}>Try again</button>}</div>;
}
export function EmptyState({ title = "No records found", detail = "Information will appear here when available." }) {
  return <div className="empty-state"><Inbox size={25}/><strong>{title}</strong><span>{detail}</span></div>;
}
export function Field({ label, required, children, hint }) {
  return <label className="field"><span>{label}{required && <b className="required"> *</b>}</span>{children}{hint && <small>{hint}</small>}</label>;
}
export function Notice({ children, tone = "info" }) {
  return <div className={`notice ${tone}`}>{children}</div>;
}
export function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value).slice(0, 10) : d.toLocaleDateString(undefined, { year:"numeric", month:"short", day:"numeric" });
}
export function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleString();
}
export function toMySqlDateTime(value) {
  const d = value ? new Date(value) : new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
}

// Lets a patient say whether they have diabetes (Type 1 / Type 2), high blood pressure, or both.
// value = { has_diabetes, diabetes_type, has_hypertension }
export function ConditionSelector({ value, onChange }) {
  const v = value || { has_diabetes: false, diabetes_type: null, has_hypertension: false };
  const set = (patch) => onChange({ ...v, ...patch });
  return <div className="condition-selector">
    <label className={`condition-card ${v.has_diabetes ? "selected" : ""}`}>
      <input type="checkbox" checked={Boolean(v.has_diabetes)} onChange={e => set({ has_diabetes: e.target.checked, diabetes_type: e.target.checked ? v.diabetes_type : null })}/>
      <span className="condition-icon"><Droplet size={18}/></span>
      <span className="condition-text"><strong>Diabetes</strong><small>Track blood glucose readings</small></span>
    </label>
    {v.has_diabetes && <div className="diabetes-type" role="radiogroup" aria-label="Diabetes type">
      <span>Type of diabetes <b className="required">*</b></span>
      <label className={`pill-option ${v.diabetes_type === "type_1" ? "selected" : ""}`}><input type="radio" name="diabetes_type" checked={v.diabetes_type === "type_1"} onChange={() => set({ diabetes_type: "type_1" })}/>Type 1</label>
      <label className={`pill-option ${v.diabetes_type === "type_2" ? "selected" : ""}`}><input type="radio" name="diabetes_type" checked={v.diabetes_type === "type_2"} onChange={() => set({ diabetes_type: "type_2" })}/>Type 2</label>
    </div>}
    <label className={`condition-card ${v.has_hypertension ? "selected" : ""}`}>
      <input type="checkbox" checked={Boolean(v.has_hypertension)} onChange={e => set({ has_hypertension: e.target.checked })}/>
      <span className="condition-icon"><Gauge size={18}/></span>
      <span className="condition-text"><strong>High blood pressure (hypertension)</strong><small>Track blood pressure readings</small></span>
    </label>
  </div>;
}

export function conditionLabels(c) {
  if (!c) return [];
  const out = [];
  if (c.has_diabetes) out.push(c.diabetes_type === "type_1" ? "Type 1 diabetes" : c.diabetes_type === "type_2" ? "Type 2 diabetes" : "Diabetes");
  if (c.has_hypertension) out.push("Hypertension");
  return out;
}
