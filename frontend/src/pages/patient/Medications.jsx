import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Pill, Plus, X, Save, PauseCircle, PlayCircle, CalendarPlus } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { FREQUENCIES, ROUTES } from "../../lib/medication";
import { exportReminderCalendar } from "../../lib/ics";
import { Card, EmptyState, Field, Loading, Notice, PageHeader, StatusBadge, formatDate } from "../../components/common/UI";

const today = () => new Date().toLocaleDateString("en-CA");
const emptyForm = () => ({
  medicine_id: "", medicine_name: "", dosage: "", frequency: "Once daily", times: [...FREQUENCIES["Once daily"]],
  route: "Oral", start_date: today(), end_date: "", prescribed_by: "", instructions: "",
});

export default function Medications() {
  const [patientId, setPatientId] = useState(null);
  const [rows, setRows] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [alertCount, setAlertCount] = useState(0);

  const load = async () => {
    try {
      const me = await api.get("/patients/me");
      const id = me.data.data.patient_id;
      setPatientId(id);
      const [records, meds] = await Promise.all([
        api.get(`/medical-records/patients/${id}/medication-records`),
        api.get("/medical-records/medicines"),
      ]);
      setRows(records.data.data || []);
      setCatalog(meds.data.data || []);
    } catch (e) { setError(getErrorMessage(e)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const grouped = useMemo(() => {
    const groups = {};
    catalog.forEach((m) => { (groups[m.medicine_type || "Other"] ||= []).push(m); });
    return groups;
  }, [catalog]);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const changeFrequency = (e) => {
    const frequency = e.target.value;
    setForm({ ...form, frequency, times: [...FREQUENCIES[frequency]] });
  };
  const changeTime = (index, value) => setForm({ ...form, times: form.times.map((t, i) => (i === index ? value : t)) });
  const downloadCalendar = async () => {
    setError(""); setMessage(""); setAlertCount(0);
    try {
      const count = await exportReminderCalendar(patientId);
      setMessage(count ? `Downloaded ${count} daily reminder${count > 1 ? "s" : ""}. Open the file on your phone or computer to add them to your calendar.` : "You have no active medication reminders to export yet.");
    } catch (err) { setError(getErrorMessage(err)); }
  };
  const closeForm = () => { setShowForm(false); setForm(emptyForm()); };

  const submit = async (e) => {
    e.preventDefault();
    setError(""); setMessage(""); setAlertCount(0);
    const isOther = form.medicine_id === "other";
    if (!form.medicine_id) { setError("Please choose a medicine."); return; }
    if (isOther && form.medicine_name.trim().length < 2) { setError("Please type the medicine name."); return; }
    setSaving(true);
    try {
      const payload = {
        medicine_id: isOther ? null : Number(form.medicine_id),
        medicine_name: isOther ? form.medicine_name.trim() : "",
        dosage: form.dosage.trim(), frequency: form.frequency, times: form.times,
        route: form.route, start_date: form.start_date, end_date: form.end_date || null,
        prescribed_by: form.prescribed_by.trim(), instructions: form.instructions.trim(),
      };
      const { data } = await api.post(`/medical-records/patients/${patientId}/medication-records`, payload);
      setMessage(data.message);
      setAlertCount(data.data?.interaction_alerts || 0);
      closeForm();
      await load();
      window.dispatchEvent(new Event("caretrack:reminders-changed"));
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setSaving(false); }
  };

  const setStatus = async (record, status) => {
    const name = record.medicine_name || "this medication";
    if (status !== "active" && !window.confirm(`Stop ${name}? Its reminders will be switched off. You can resume it later.`)) return;
    setBusyId(record.medication_record_id); setError(""); setMessage(""); setAlertCount(0);
    try {
      await api.patch(`/medical-records/patients/${patientId}/medication-records/${record.medication_record_id}/status`, { medication_status: status });
      setMessage(status === "active" ? `${name} was resumed.` : `${name} was stopped.`);
      await load();
      window.dispatchEvent(new Event("caretrack:reminders-changed"));
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setBusyId(null); }
  };

  if (loading) return <Loading/>;

  return <>
    <PageHeader title="Medications" subtitle="Add and manage the medicines you take. Reminders are created from the times you choose."
      action={!showForm && <div className="header-actions"><button className="btn btn-secondary" onClick={downloadCalendar}><CalendarPlus size={16}/> Add reminders to phone calendar</button><button className="btn btn-primary" onClick={() => setShowForm(true)}><Plus size={16}/> Add medication</button></div>}/>

    {message && <Notice tone="success">{message}</Notice>}
    {alertCount > 0 && <Notice tone="danger">{alertCount} possible drug interaction{alertCount > 1 ? "s were" : " was"} found with your other medicines. <Link className="text-link" to="/alerts">Review safety alerts</Link> and speak to your doctor or pharmacist.</Notice>}
    {error && <Notice tone="danger">{error}</Notice>}

    {showForm && <div className="card form-card">
      <div className="card-head"><div><h2>Add a medication</h2><p>Enter what is on your prescription or medicine label. Fields marked * are required.</p></div>
        <button className="close-btn" onClick={closeForm} aria-label="Close form" type="button"><X size={18}/></button></div>
      <form onSubmit={submit} className="form-grid">
        <Field label="Medicine" required>
          <select name="medicine_id" value={form.medicine_id} onChange={change} required>
            <option value="">Select a medicine</option>
            {Object.entries(grouped).map(([type, list]) => <optgroup key={type} label={type}>{list.map((m) => <option key={m.medicine_id} value={m.medicine_id}>{m.medicine_name}{m.brand_name && m.brand_name !== m.medicine_name ? ` (${m.brand_name})` : ""}</option>)}</optgroup>)}
            <option value="other">Other (not in the list)…</option>
          </select>
        </Field>
        {form.medicine_id === "other"
          ? <Field label="Medicine name" required><input name="medicine_name" value={form.medicine_name} onChange={change} maxLength={150} placeholder="Type the medicine name"/></Field>
          : <div className="grid-spacer"/>}
        <Field label="Dosage" required hint="For example: 500 mg, 1 tablet, 10 units"><input name="dosage" value={form.dosage} onChange={change} maxLength={100} required/></Field>
        <Field label="How often" required>
          <select name="frequency" value={form.frequency} onChange={changeFrequency}>{Object.keys(FREQUENCIES).map((f) => <option key={f}>{f}</option>)}</select>
        </Field>
        {form.times.length > 0 && <div className="field full-row"><span>Dose times <b className="required">*</b></span>
          <div className="time-row">{form.times.map((t, i) => <input key={i} type="time" value={t} onChange={(e) => changeTime(i, e.target.value)} required/>)}</div>
          <small>You will get a reminder for each of these times every day.</small></div>}
        <Field label="Route"><select name="route" value={form.route} onChange={change}>{ROUTES.map((r) => <option key={r}>{r}</option>)}</select></Field>
        <Field label="Prescribed by"><input name="prescribed_by" value={form.prescribed_by} onChange={change} maxLength={150} placeholder="Doctor's name (optional)"/></Field>
        <Field label="Start date" required><input type="date" name="start_date" value={form.start_date} onChange={change} required/></Field>
        <Field label="End date" hint="Leave empty for long-term medicines"><input type="date" name="end_date" value={form.end_date} min={form.start_date} onChange={change}/></Field>
        <div className="field full-row"><span>Instructions</span><textarea name="instructions" rows={2} value={form.instructions} onChange={change} placeholder="For example: take after food (optional)"/></div>
        <div className="form-actions"><button className="btn btn-primary" disabled={saving}><Save size={16}/>{saving ? "Saving…" : "Save medication"}</button><button type="button" className="btn btn-secondary" onClick={closeForm}>Cancel</button></div>
      </form>
    </div>}

    <Card title="Medication records" subtitle={`${rows.length} record${rows.length === 1 ? "" : "s"}`}>
      <div className="table-wrap"><table><thead><tr><th>Medicine</th><th>Dosage</th><th>Frequency</th><th>Start date</th><th>End date</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>{rows.map((r, i) => <tr key={r.medication_record_id || i}>
          <td><div className="table-title"><span className="table-icon"><Pill size={16}/></span>{r.medicine_name || "Medication"}</div></td>
          <td>{r.dosage}</td><td>{r.frequency}</td><td>{formatDate(r.start_date)}</td><td>{formatDate(r.end_date)}</td>
          <td><StatusBadge value={r.medication_status}/></td>
          <td>{r.medication_status === "active"
            ? <button className="btn btn-danger btn-sm" disabled={busyId === r.medication_record_id} onClick={() => setStatus(r, "discontinued")}><PauseCircle size={14}/> Stop</button>
            : <button className="btn btn-secondary btn-sm" disabled={busyId === r.medication_record_id} onClick={() => setStatus(r, "active")}><PlayCircle size={14}/> Resume</button>}</td>
        </tr>)}</tbody></table>
        {!rows.length && <EmptyState title="No medication records" detail="Click “Add medication” to add the medicines you take."/>}
      </div>
    </Card>
  </>;
}
