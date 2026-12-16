import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, FlaskConical, Pencil, Save, Trash2, TrendingDown, TrendingUp, X, Activity } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { Card, EmptyState, Field, Loading, Notice, PageHeader, StatCard, formatDate } from "../../components/common/UI";
import { Hba1cChart } from "../../components/patient/Hba1cChart";
import { todayKtm } from "../../lib/dates";

const INTERVALS = [["", "Not sure yet"], ["1", "In 1 month"], ["2", "In 2 months"], ["3", "In 3 months"], ["4", "In 4 months"], ["6", "In 6 months"], ["12", "In 12 months"]];
const blankForm = () => ({ hba1c_value: "", test_date: todayKtm(), lab_name: "", next_test_months: "3", notes: "" });

export default function Hba1c() {
  const { profile } = useAuth();
  const patientId = profile?.patient_id;
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notDiabetic, setNotDiabetic] = useState(false);
  const [form, setForm] = useState(blankForm());
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    if (!patientId) return;
    try {
      const { data } = await api.get(`/medical-records/patients/${patientId}/hba1c`);
      setOverview(data.data);
      setNotDiabetic(false);
    } catch (e) {
      if (e?.response?.status === 403) setNotDiabetic(true);
      else setError(getErrorMessage(e));
    } finally { setLoading(false); }
  }, [patientId]);

  useEffect(() => { load(); }, [load]);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const resetForm = () => { setForm(blankForm()); setEditingId(null); };

  const submit = async (e) => {
    e.preventDefault();
    setError(""); setMessage("");
    const value = Number(form.hba1c_value);
    if (!form.hba1c_value || !Number.isFinite(value) || value < 3 || value > 20) { setError("Enter your HbA1c as a percentage between 3 and 20 (for example 7.2)."); return; }
    setSaving(true);
    try {
      const body = { hba1c_value: value, test_date: form.test_date, lab_name: form.lab_name.trim(), next_test_months: form.next_test_months || null, notes: form.notes.trim() };
      if (editingId) await api.put(`/medical-records/patients/${patientId}/hba1c/${editingId}`, body);
      else await api.post(`/medical-records/patients/${patientId}/hba1c`, body);
      setMessage(editingId ? "HbA1c result updated." : "HbA1c result saved.");
      resetForm();
      await load();
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setSaving(false); }
  };

  const startEdit = (r) => {
    setEditingId(r.hba1c_id); setError(""); setMessage("");
    setForm({ hba1c_value: String(r.hba1c_value), test_date: r.test_date, lab_name: r.lab_name || "", next_test_months: r.next_test_months ? String(r.next_test_months) : "", notes: r.notes || "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const remove = async (r) => {
    if (!window.confirm(`Delete the ${r.hba1c_value.toFixed(1)}% result from ${formatDate(r.test_date)}?`)) return;
    setError(""); setMessage("");
    try {
      await api.delete(`/medical-records/patients/${patientId}/hba1c/${r.hba1c_id}`);
      if (editingId === r.hba1c_id) resetForm();
      setMessage("HbA1c result deleted.");
      await load();
    } catch (err) { setError(getErrorMessage(err)); }
  };

  if (loading) return <Loading/>;
  if (notDiabetic) {
    return <>
      <PageHeader title="HbA1c monitoring" subtitle="Long-term blood glucose control from laboratory tests."/>
      <Notice tone="info">HbA1c monitoring is available for patients with diabetes. If this is wrong, update your conditions on your <Link className="text-link" to="/profile">profile page</Link>.</Notice>
    </>;
  }
  if (!overview) {
    return <>
      <PageHeader title="HbA1c monitoring" subtitle="Record your laboratory HbA1c results and follow how they change over months."/>
      {error && <Notice tone="danger">{error}</Notice>}
      <button className="btn btn-secondary" onClick={() => { setError(""); setLoading(true); load(); }}>Try again</button>
    </>;
  }

  const { records, summary } = overview;
  const { latest, previous, change: delta, next_test: next } = summary;
  const nextText = !latest ? "Add a result first"
    : next.status === "not_set" ? "Set when you add a result"
    : next.status === "overdue" ? `Overdue since ${formatDate(next.due_date)}`
    : `${formatDate(next.due_date)} (${next.days_until === 0 ? "today" : `in ${next.days_until} day${next.days_until === 1 ? "" : "s"}`})`;

  return <>
    <PageHeader title="HbA1c monitoring" subtitle="Record your laboratory HbA1c results and follow how they change over months."/>

    {message && <Notice tone="success">{message}</Notice>}
    {error && <Notice tone="danger">{error}</Notice>}
    {next?.status === "overdue" && <Notice tone="danger">Your next HbA1c test looks overdue. Ask your doctor or laboratory about booking one.</Notice>}
    {next?.status === "due_soon" && <Notice tone="info">Your next HbA1c test is due in {next.days_until} day{next.days_until === 1 ? "" : "s"} ({formatDate(next.due_date)}).</Notice>}
    {summary.pregnancy_note && <Notice tone="info">HbA1c is interpreted differently in pregnancy. Please follow your doctor’s advice about targets and testing.</Notice>}

    <div className="stat-grid">
      <StatCard label="Latest HbA1c" value={latest ? `${latest.hba1c_value.toFixed(1)}%` : "—"} detail={latest ? `${summary.above_general_target ? "Above" : "At or below"} the ${summary.general_target}% general target · ${formatDate(latest.test_date)}` : "No results yet"} icon={FlaskConical} tone={summary.above_general_target ? "amber" : "teal"}/>
      <StatCard label="Previous result" value={previous ? `${previous.hba1c_value.toFixed(1)}%` : "—"} detail={delta ? (delta.direction === "same" ? "No change since then" : `${delta.direction === "down" ? "Down" : "Up"} ${delta.points.toFixed(1)} percentage points`) : previous ? "" : "Needs two results to compare"} icon={delta?.direction === "up" ? TrendingUp : TrendingDown} tone="blue"/>
      <StatCard label="Estimated average glucose" value={latest ? `${latest.eag.mgdl} mg/dL` : "—"} detail={latest ? `About ${latest.eag.mmol} mmol/L (calculated from HbA1c)` : ""} icon={Activity} tone="teal"/>
      <StatCard label="Next test" value={next?.due_date ? formatDate(next.due_date) : "—"} detail={nextText} icon={CalendarClock} tone={next?.status === "overdue" ? "red" : "blue"}/>
    </div>

    <Card title="HbA1c history" subtitle="Your laboratory results over time"><Hba1cChart records={records} target={summary.general_target}/></Card>

    <div className="two-column-page">
      <Card title={editingId ? "Edit result" : "Add a laboratory result"} subtitle="Enter results from a laboratory report. HbA1c is not measured daily.">
        <form onSubmit={submit} className="form-stack">
          <Field label="HbA1c result (%)" required hint="For example 7.2"><input name="hba1c_value" type="number" inputMode="decimal" step="0.1" min="3" max="20" value={form.hba1c_value} onChange={change} required/></Field>
          <Field label="Test date" required><input name="test_date" type="date" max={todayKtm()} value={form.test_date} onChange={change} required/></Field>
          <Field label="Laboratory (optional)"><input name="lab_name" value={form.lab_name} maxLength={150} onChange={change} placeholder="e.g. City Hospital Lab"/></Field>
          <Field label="When should the next test be?" hint="Follow your doctor’s advice. Many people are tested every 3 to 6 months."><select name="next_test_months" value={form.next_test_months} onChange={change}>{INTERVALS.map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select></Field>
          <Field label="Notes (optional)"><textarea name="notes" rows={2} maxLength={2000} value={form.notes} onChange={change}/></Field>
          <div className="form-actions">
            <button className="btn btn-primary" disabled={saving}><Save size={16}/>{saving ? "Saving…" : editingId ? "Update result" : "Save result"}</button>
            {editingId && <button type="button" className="btn btn-secondary" onClick={resetForm}><X size={16}/> Cancel</button>}
          </div>
        </form>
      </Card>

      <Card title="Test history" subtitle={`${records.length} result${records.length === 1 ? "" : "s"} recorded`}>
        <div className="table-wrap"><table><thead><tr><th>Date</th><th>HbA1c</th><th>Est. avg glucose</th><th>Laboratory</th><th>Actions</th></tr></thead>
          <tbody>{records.map((r) => <tr key={r.hba1c_id}>
            <td>{formatDate(r.test_date)}</td>
            <td><strong>{r.hba1c_value.toFixed(1)}%</strong></td>
            <td>{r.eag.mgdl} mg/dL</td>
            <td>{r.lab_name || "—"}</td>
            <td><div className="row-actions"><button className="btn btn-secondary btn-sm" onClick={() => startEdit(r)} aria-label={`Edit result from ${r.test_date}`}><Pencil size={14}/></button><button className="btn btn-danger btn-sm" onClick={() => remove(r)} aria-label={`Delete result from ${r.test_date}`}><Trash2 size={14}/></button></div></td>
          </tr>)}</tbody></table>
          {!records.length && <EmptyState title="No HbA1c results yet" detail="Add your first laboratory result using the form."/>}
        </div>
      </Card>
    </div>

    <Notice tone="info">
      <strong>About these numbers.</strong> The estimated average glucose (eAG) is calculated from your HbA1c (28.7 × HbA1c − 46.7 mg/dL) and is not the same as your daily finger-prick readings. The 7% line is a general target many adults aim for; your own target may be different. CareTrack does not give medical advice. Please do not change your medicines based on this page — speak to your doctor.
    </Notice>
  </>;
}
