import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, ClipboardList, Plus, Trash2 } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { ConditionSelector, Field, Loading, Notice } from "../../components/common/UI";
import { FREQUENCIES, groupCatalog } from "../../lib/medication";
import { durationSince, todayKtm } from "../../lib/dates";

const STEPS = ["Disease information", "Previous records", "Medication history", "Additional information"];

const COMPLICATIONS = [
  ["eye_problems", "Eye problems (retinopathy)"],
  ["nerve_damage", "Nerve damage / numbness"],
  ["kidney_disease", "Kidney disease"],
  ["foot_problems", "Foot ulcers or foot problems"],
  ["heart_disease", "Heart disease"],
  ["stroke", "Stroke"],
];
const FAMILY = [
  ["diabetes", "Diabetes"],
  ["hypertension", "High blood pressure"],
  ["heart_disease", "Heart disease"],
  ["stroke", "Stroke"],
  ["kidney_disease", "Kidney disease"],
];

const blankCurrent = () => ({ medicine_id: "", medicine_name: "", dosage: "", frequency: "Once daily", times: [...FREQUENCIES["Once daily"]] });
const blankPrevious = () => ({ medicine_id: "", medicine_name: "", dosage: "", end_date: "", reason: "" });
const orNull = (v) => (v === "" || v === undefined ? null : v);

// Medicine drop-down used in the medication rows
function MedicineSelect({ catalog, value, onChange }) {
  const groups = groupCatalog(catalog);
  return (
    <select value={value} onChange={onChange}>
      <option value="">Select a medicine</option>
      {Object.entries(groups).map(([type, list]) => (
        <optgroup key={type} label={type}>
          {list.map((m) => <option key={m.medicine_id} value={m.medicine_id}>{m.medicine_name}</option>)}
        </optgroup>
      ))}
      <option value="other">Other (not in the list)…</option>
    </select>
  );
}

function YesNo({ name, value, onChange }) {
  return (
    <div className="pill-row" role="radiogroup">
      {[["yes", "Yes"], ["no", "No"]].map(([v, label]) => (
        <label key={v} className={`pill-option ${value === v ? "selected" : ""}`}>
          <input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} />{label}
        </label>
      ))}
    </div>
  );
}

function CheckGroup({ options, value, onChange }) {
  const toggle = (key) => {
    const selected = value.selected.includes(key) ? value.selected.filter((x) => x !== key) : [...value.selected, key];
    onChange({ ...value, selected });
  };
  return (
    <div className="check-grid">
      {options.map(([key, label]) => (
        <label key={key} className={`check-chip ${value.selected.includes(key) ? "selected" : ""}`}>
          <input type="checkbox" checked={value.selected.includes(key)} onChange={() => toggle(key)} />{label}
        </label>
      ))}
    </div>
  );
}

export default function HealthProfile() {
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
  const today = todayKtm();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [completed, setCompleted] = useState(false);   // questionnaire already finished once?
  const [activeMeds, setActiveMeds] = useState(0);
  const [catalog, setCatalog] = useState([]);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [summary, setSummary] = useState(null);

  const [cond, setCond] = useState({
    has_diabetes: false, diabetes_type: null, has_hypertension: false,
    diabetes_diagnosis_date: "", diabetes_diagnosed_by: "", hypertension_diagnosis_date: "", hypertension_diagnosed_by: "",
  });
  const [rec, setRec] = useState({ last_checkup_date: "", measured_on: "", glucose_unit: "mg/dL", fasting_glucose: "", postmeal_glucose: "", systolic: "", diastolic: "", hba1c_value: "", hba1c_date: "" });
  const [meds, setMeds] = useState({ taking: "", current: [], changed: "", previous: [] });
  const [extra, setExtra] = useState({
    other_conditions: "", allergies: "", previous_hospitalizations: "", additional_notes: "",
    complications: { selected: [], other: "" }, family: { selected: [], other: "" },
  });

  useEffect(() => {
    (async () => {
      try {
        const [profileRes, medsRes] = await Promise.all([api.get("/health-profile"), api.get("/medical-records/medicines")]);
        const d = profileRes.data.data;
        setCompleted(d.onboarding_completed);
        setActiveMeds(d.active_medications);
        setCatalog(medsRes.data.data || []);
        const c = d.conditions;
        setCond({
          has_diabetes: c.has_diabetes, diabetes_type: c.diabetes_type, has_hypertension: c.has_hypertension,
          diabetes_diagnosis_date: c.diabetes_diagnosis_date || "", diabetes_diagnosed_by: c.diabetes_diagnosed_by || "",
          hypertension_diagnosis_date: c.hypertension_diagnosis_date || "", hypertension_diagnosed_by: c.hypertension_diagnosed_by || "",
        });
        const h = d.history;
        setRec((r) => ({ ...r, last_checkup_date: h.last_checkup_date || "" }));
        setExtra({
          other_conditions: h.other_conditions, allergies: h.allergies, previous_hospitalizations: h.previous_hospitalizations,
          additional_notes: h.additional_notes,
          complications: { selected: h.previous_complications.selected || [], other: h.previous_complications.other || "" },
          family: { selected: h.family_history.selected || [], other: h.family_history.other || "" },
        });
      } catch (e) { setLoadError(getErrorMessage(e)); }
      finally { setLoading(false); }
    })();
  }, []);

  // ---------- validation (returns a message, or "" when OK) ----------
  const validate = (i) => {
    if (i === 0) {
      if (!cond.has_diabetes && !cond.has_hypertension) return "Please select at least one condition.";
      if (cond.has_diabetes && !cond.diabetes_type) return "Please choose the type of diabetes.";
      if (cond.has_diabetes && cond.diabetes_diagnosis_date > today) return "The diabetes diagnosis date cannot be in the future.";
      if (cond.has_hypertension && cond.hypertension_diagnosis_date > today) return "The blood pressure diagnosis date cannot be in the future.";
    }
    if (i === 1) {
      if (rec.last_checkup_date > today) return "The last checkup date cannot be in the future.";
      if (!completed) {
        if (rec.measured_on > today) return "The date of your previous readings cannot be in the future.";
        if (rec.hba1c_date > today) return "The HbA1c test date cannot be in the future.";
        if (rec.hba1c_value !== "" && (Number(rec.hba1c_value) < 3 || Number(rec.hba1c_value) > 20)) return "HbA1c should be a percentage between 3 and 20 (for example 7.2).";
        const s = rec.systolic, d = rec.diastolic;
        if ((s === "") !== (d === "")) return "Enter both blood pressure numbers (upper and lower), or leave both empty.";
        if (s !== "" && Number(s) <= Number(d)) return "The upper blood pressure number must be higher than the lower one.";
      }
    }
    if (i === 2 && !completed) {
      if (meds.taking === "yes") {
        if (!meds.current.length) return "Add at least one medicine, or choose “No”.";
        for (const m of meds.current) {
          if (!m.medicine_id) return "Please choose a medicine for every row you added.";
          if (m.medicine_id === "other" && m.medicine_name.trim().length < 2) return "Please type the name of the medicine.";
          if (!m.dosage.trim()) return "Please enter the dosage for every current medicine (for example 500 mg).";
          if (m.frequency !== "As needed" && m.times.some((t) => !t)) return "Please fill in every dose time.";
        }
      }
      if (meds.changed === "yes") {
        if (!meds.previous.length) return "Add at least one medicine, or choose “No”.";
        for (const m of meds.previous) {
          if (!m.medicine_id) return "Please choose a medicine for every previous medicine row.";
          if (m.medicine_id === "other" && m.medicine_name.trim().length < 2) return "Please type the name of the medicine.";
          if (m.end_date > today) return "A stop date cannot be in the future.";
        }
      }
    }
    return "";
  };

  const next = () => {
    const message = validate(step);
    setError(message);
    if (!message) { setStep(step + 1); window.scrollTo({ top: 0, behavior: "smooth" }); }
  };
  const back = () => { setError(""); setStep(step - 1); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const skip = () => { sessionStorage.setItem("caretrack_skip_profile", "1"); navigate("/dashboard"); };

  const medPayload = (m) => ({
    medicine_id: m.medicine_id === "other" ? null : Number(m.medicine_id),
    medicine_name: m.medicine_id === "other" ? m.medicine_name.trim() : "",
  });

  const finish = async () => {
    for (let i = 0; i < 3; i++) {
      const message = validate(i);
      if (message) { setStep(i); setError(message); return; }
    }
    setSaving(true); setError("");
    try {
      const payload = {
        conditions: {
          has_diabetes: cond.has_diabetes, diabetes_type: cond.has_diabetes ? cond.diabetes_type : null,
          diabetes_diagnosis_date: orNull(cond.diabetes_diagnosis_date), diabetes_diagnosed_by: orNull(cond.diabetes_diagnosed_by),
          has_hypertension: cond.has_hypertension,
          hypertension_diagnosis_date: orNull(cond.hypertension_diagnosis_date), hypertension_diagnosed_by: orNull(cond.hypertension_diagnosed_by),
        },
        last_checkup_date: orNull(rec.last_checkup_date),
        other_conditions: extra.other_conditions, allergies: extra.allergies,
        previous_hospitalizations: extra.previous_hospitalizations, additional_notes: extra.additional_notes,
        previous_complications: extra.complications, family_history: extra.family,
      };
      if (!completed) {
        payload.readings = {
          glucose_unit: rec.glucose_unit, fasting_glucose: rec.fasting_glucose, postmeal_glucose: rec.postmeal_glucose,
          systolic: rec.systolic, diastolic: rec.diastolic, measured_on: orNull(rec.measured_on),
          hba1c_value: rec.hba1c_value, hba1c_date: orNull(rec.hba1c_date),
        };
        payload.medications = {
          taking_any: meds.taking === "yes",
          current: meds.current.map((m) => ({ ...medPayload(m), dosage: m.dosage.trim(), frequency: m.frequency, times: m.frequency === "As needed" ? [] : m.times })),
          changed_any: meds.changed === "yes",
          previous: meds.previous.map((m) => ({ ...medPayload(m), dosage: m.dosage.trim(), end_date: orNull(m.end_date), reason: m.reason.trim() })),
        };
      }
      const { data } = await api.put("/health-profile", payload);
      await refreshProfile();
      window.dispatchEvent(new Event("caretrack:reminders-changed"));
      setSummary(data.data);
    } catch (e) { setError(getErrorMessage(e)); }
    finally { setSaving(false); }
  };

  // ---------- helpers for the medicine rows ----------
  const updateRow = (key, index, patch) => setMeds((m) => ({ ...m, [key]: m[key].map((row, i) => (i === index ? { ...row, ...patch } : row)) }));
  const removeRow = (key, index) => setMeds((m) => ({ ...m, [key]: m[key].filter((_, i) => i !== index) }));
  const answerTaking = (v) => setMeds((m) => ({ ...m, taking: v, current: v === "yes" && !m.current.length ? [blankCurrent()] : m.current }));
  const answerChanged = (v) => setMeds((m) => ({ ...m, changed: v, previous: v === "yes" && !m.previous.length ? [blankPrevious()] : m.previous }));

  if (loading) return <Loading />;
  if (loadError) return <Notice tone="danger">{loadError}</Notice>;

  // ---------- finished screen ----------
  if (summary) {
    return (
      <div className="form-page card hp-done">
        <CheckCircle2 size={46} className="hp-done-icon" />
        <h2>Your health profile is saved</h2>
        <p>Thank you. This information helps CareTrack show the right pages and keep your records in one place.</p>
        <ul className="hp-summary">
          {summary.readings_saved > 0 && <li>{summary.readings_saved} previous reading{summary.readings_saved > 1 ? "s" : ""} added to your history</li>}
          {summary.medications_added > 0 && <li>{summary.medications_added} current medicine{summary.medications_added > 1 ? "s" : ""} added with reminders</li>}
          {summary.previous_medications_added > 0 && <li>{summary.previous_medications_added} previous medicine{summary.previous_medications_added > 1 ? "s" : ""} recorded</li>}
        </ul>
        {summary.interaction_alerts > 0 && <Notice tone="danger">{summary.interaction_alerts} possible drug interaction{summary.interaction_alerts > 1 ? "s were" : " was"} found between your medicines. <Link className="text-link" to="/alerts">Review safety alerts</Link> and speak to your doctor or pharmacist.</Notice>}
        {summary.warnings.map((w) => <Notice key={w} tone="info">{w}</Notice>)}
        <div className="form-actions"><button className="btn btn-primary" onClick={() => navigate("/dashboard")}>Go to my dashboard <ArrowRight size={16} /></button></div>
      </div>
    );
  }

  const diabetesDuration = durationSince(cond.diabetes_diagnosis_date);
  const htnDuration = durationSince(cond.hypertension_diagnosis_date);
  const last = step === STEPS.length - 1;

  return (
    <div className="hp-wrap">
      <div className="hp-header">
        <div className="hp-title"><span className="table-icon"><ClipboardList size={18} /></span><div><h1>Your Health Profile</h1><p>This helps us understand your medical background. You can skip anything you don’t know.</p></div></div>
        {!completed && <button type="button" className="btn btn-secondary btn-sm" onClick={skip}>Skip for now</button>}
      </div>

      <div className="hp-progress" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
        <div className="hp-progress-bar"><div style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
        <ol className="hp-steps">
          {STEPS.map((label, i) => (
            <li key={label} className={i === step ? "current" : i < step ? "done" : ""}><span>{i < step ? <Check size={13} /> : i + 1}</span>{label}</li>
          ))}
        </ol>
      </div>

      <div className="card form-card hp-card">
        <p className="hp-stepcount">Step {step + 1} of {STEPS.length}</p>
        {error && <Notice tone="danger">{error}</Notice>}

        {/* ---------------- Step 1 ---------------- */}
        {step === 0 && <>
          <h2>Disease information</h2>
          <p className="hp-lead">Tell us about your diagnosed condition(s).</p>
          <ConditionSelector value={cond} onChange={(c) => setCond({ ...cond, ...c })} />
          {cond.has_diabetes && <div className="detail-card">
            <h3>Diabetes details</h3>
            <div className="form-grid">
              <Field label="When were you first diagnosed?" hint="An approximate date is fine."><input type="date" max={today} value={cond.diabetes_diagnosis_date} onChange={(e) => setCond({ ...cond, diabetes_diagnosis_date: e.target.value })} /></Field>
              <Field label="Who diagnosed your condition?"><select value={cond.diabetes_diagnosed_by} onChange={(e) => setCond({ ...cond, diabetes_diagnosed_by: e.target.value })}><option value="">Not sure / prefer not to say</option><option value="doctor">Doctor</option><option value="hospital">Hospital</option><option value="other">Other</option></select></Field>
            </div>
            {diabetesDuration && <p className="duration-line">Living with diabetes for about <strong>{diabetesDuration}</strong></p>}
          </div>}
          {cond.has_hypertension && <div className="detail-card">
            <h3>High blood pressure details</h3>
            <div className="form-grid">
              <Field label="When were you first diagnosed?" hint="An approximate date is fine."><input type="date" max={today} value={cond.hypertension_diagnosis_date} onChange={(e) => setCond({ ...cond, hypertension_diagnosis_date: e.target.value })} /></Field>
              <Field label="Who diagnosed your condition?"><select value={cond.hypertension_diagnosed_by} onChange={(e) => setCond({ ...cond, hypertension_diagnosed_by: e.target.value })}><option value="">Not sure / prefer not to say</option><option value="doctor">Doctor</option><option value="hospital">Hospital</option><option value="other">Other</option></select></Field>
            </div>
            {htnDuration && <p className="duration-line">Living with high blood pressure for about <strong>{htnDuration}</strong></p>}
          </div>}
        </>}

        {/* ---------------- Step 2 ---------------- */}
        {step === 1 && <>
          <h2>Previous medical records</h2>
          <p className="hp-lead">Enter what you know. You don’t need to remember old measurements — leave anything blank.</p>
          <div className="form-grid">
            <Field label="When was your last medical checkup?"><input type="date" max={today} value={rec.last_checkup_date} onChange={(e) => setRec({ ...rec, last_checkup_date: e.target.value })} /></Field>
          </div>
          {completed
            ? <Notice tone="info">Previous readings are saved only once. To add new readings, use the Glucose readings and Blood pressure pages.</Notice>
            : <>
              {cond.has_diabetes && <div className="detail-card">
                <h3>Blood glucose (if you know it)</h3>
                <div className="form-grid">
                  <Field label="Latest fasting blood sugar"><input inputMode="decimal" type="number" step="0.1" min="0" value={rec.fasting_glucose} onChange={(e) => setRec({ ...rec, fasting_glucose: e.target.value })} placeholder="e.g. 110" /></Field>
                  <Field label="Latest post-meal blood sugar"><input inputMode="decimal" type="number" step="0.1" min="0" value={rec.postmeal_glucose} onChange={(e) => setRec({ ...rec, postmeal_glucose: e.target.value })} placeholder="e.g. 160" /></Field>
                  <Field label="Unit"><select value={rec.glucose_unit} onChange={(e) => setRec({ ...rec, glucose_unit: e.target.value })}><option>mg/dL</option><option>mmol/L</option></select></Field>
                </div>
                <div className="form-grid">
                  <Field label="Latest HbA1c (laboratory test)" hint="In %, for example 7.2"><input inputMode="decimal" type="number" step="0.1" min="0" value={rec.hba1c_value} onChange={(e) => setRec({ ...rec, hba1c_value: e.target.value })} placeholder="e.g. 7.2" /></Field>
                  <Field label="Date of that HbA1c test"><input type="date" max={today} value={rec.hba1c_date} onChange={(e) => setRec({ ...rec, hba1c_date: e.target.value })} /></Field>
                </div>
              </div>}
              {cond.has_hypertension && <div className="detail-card">
                <h3>Blood pressure (if you know it)</h3>
                <div className="form-grid">
                  <Field label="Upper number (systolic)"><input inputMode="numeric" type="number" min="0" value={rec.systolic} onChange={(e) => setRec({ ...rec, systolic: e.target.value })} placeholder="e.g. 130" /></Field>
                  <Field label="Lower number (diastolic)"><input inputMode="numeric" type="number" min="0" value={rec.diastolic} onChange={(e) => setRec({ ...rec, diastolic: e.target.value })} placeholder="e.g. 85" /></Field>
                </div>
              </div>}
              <div className="form-grid">
                <Field label="When were these readings taken?" hint="Leave empty if you are not sure."><input type="date" max={today} value={rec.measured_on} onChange={(e) => setRec({ ...rec, measured_on: e.target.value })} /></Field>
              </div>
              <p className="muted-copy">Readings you enter here are added to your history and charts, marked as self-reported.</p>
            </>}
        </>}

        {/* ---------------- Step 3 ---------------- */}
        {step === 2 && <>
          <h2>Medication history</h2>
          {completed
            ? <>
              <p className="hp-lead">You have {activeMeds} active medicine{activeMeds === 1 ? "" : "s"} saved.</p>
              <Notice tone="info">Your medication history was saved when you first completed this profile. To add, stop or change a medicine, use the <Link className="text-link" to="/medications">Medications page</Link>.</Notice>
            </>
            : <>
              <p className="hp-lead">This connects your background with your medication reminders.</p>
              <div className="question">
                <strong>Are you currently taking any medication?</strong>
                <YesNo name="taking" value={meds.taking} onChange={answerTaking} />
              </div>
              {meds.taking === "yes" && <div className="med-rows">
                {meds.current.map((m, i) => (
                  <div className="med-row" key={i}>
                    <div className="med-row-head"><strong>Medicine {i + 1}</strong>{meds.current.length > 1 && <button type="button" className="close-btn" aria-label="Remove medicine" onClick={() => removeRow("current", i)}><Trash2 size={16} /></button>}</div>
                    <div className="form-grid">
                      <Field label="Medicine" required><MedicineSelect catalog={catalog} value={m.medicine_id} onChange={(e) => updateRow("current", i, { medicine_id: e.target.value })} /></Field>
                      {m.medicine_id === "other" ? <Field label="Medicine name" required><input value={m.medicine_name} maxLength={150} onChange={(e) => updateRow("current", i, { medicine_name: e.target.value })} /></Field> : <div className="grid-spacer" />}
                      <Field label="Prescribed dosage" required hint="e.g. 500 mg, 1 tablet, 10 units"><input value={m.dosage} maxLength={100} onChange={(e) => updateRow("current", i, { dosage: e.target.value })} /></Field>
                      <Field label="How often do you take it?" required><select value={m.frequency} onChange={(e) => updateRow("current", i, { frequency: e.target.value, times: [...FREQUENCIES[e.target.value]] })}>{Object.keys(FREQUENCIES).map((f) => <option key={f}>{f}</option>)}</select></Field>
                      {m.times.length > 0 && <div className="field full-row"><span>Dose times</span><div className="time-row">{m.times.map((t, ti) => <input key={ti} type="time" value={t} onChange={(e) => updateRow("current", i, { times: m.times.map((x, xi) => (xi === ti ? e.target.value : x)) })} />)}</div><small>We will remind you at these times every day.</small></div>}
                    </div>
                  </div>
                ))}
                {meds.current.length < 15 && <button type="button" className="btn btn-secondary btn-sm" onClick={() => setMeds((x) => ({ ...x, current: [...x.current, blankCurrent()] }))}><Plus size={15} /> Add another medicine</button>}
              </div>}

              <div className="question">
                <strong>Have you previously changed or stopped any medication?</strong>
                <YesNo name="changed" value={meds.changed} onChange={answerChanged} />
              </div>
              {meds.changed === "yes" && <div className="med-rows">
                {meds.previous.map((m, i) => (
                  <div className="med-row" key={i}>
                    <div className="med-row-head"><strong>Previous medicine {i + 1}</strong>{meds.previous.length > 1 && <button type="button" className="close-btn" aria-label="Remove medicine" onClick={() => removeRow("previous", i)}><Trash2 size={16} /></button>}</div>
                    <div className="form-grid">
                      <Field label="Medicine" required><MedicineSelect catalog={catalog} value={m.medicine_id} onChange={(e) => updateRow("previous", i, { medicine_id: e.target.value })} /></Field>
                      {m.medicine_id === "other" ? <Field label="Medicine name" required><input value={m.medicine_name} maxLength={150} onChange={(e) => updateRow("previous", i, { medicine_name: e.target.value })} /></Field> : <div className="grid-spacer" />}
                      <Field label="Dosage (if you remember)"><input value={m.dosage} maxLength={100} onChange={(e) => updateRow("previous", i, { dosage: e.target.value })} /></Field>
                      <Field label="Roughly when did you stop or change it?"><input type="date" max={today} value={m.end_date} onChange={(e) => updateRow("previous", i, { end_date: e.target.value })} /></Field>
                      <div className="field full-row"><span>Why was it stopped or changed?</span><input value={m.reason} maxLength={300} onChange={(e) => updateRow("previous", i, { reason: e.target.value })} placeholder="e.g. side effects, dose increased, doctor changed it (optional)" /></div>
                    </div>
                  </div>
                ))}
                {meds.previous.length < 15 && <button type="button" className="btn btn-secondary btn-sm" onClick={() => setMeds((x) => ({ ...x, previous: [...x.previous, blankPrevious()] }))}><Plus size={15} /> Add another medicine</button>}
              </div>}
            </>}
        </>}

        {/* ---------------- Step 4 ---------------- */}
        {step === 3 && <>
          <h2>Additional medical information</h2>
          <p className="hp-lead">All of these are optional.</p>
          <div className="form-grid">
            <div className="field full-row"><span>Other existing medical conditions</span><textarea rows={2} maxLength={2000} value={extra.other_conditions} onChange={(e) => setExtra({ ...extra, other_conditions: e.target.value })} placeholder="e.g. high cholesterol, thyroid problems" /></div>
            <div className="field full-row"><span>Known medication allergies</span><textarea rows={2} maxLength={2000} value={extra.allergies} onChange={(e) => setExtra({ ...extra, allergies: e.target.value })} placeholder="e.g. Penicillin — skin rash" /></div>
            <div className="field full-row"><span>Previous hospitalizations related to your condition</span><textarea rows={2} maxLength={2000} value={extra.previous_hospitalizations} onChange={(e) => setExtra({ ...extra, previous_hospitalizations: e.target.value })} placeholder="e.g. 2021 — admitted for very high blood sugar" /></div>
          </div>
          <div className="question">
            <strong>Complications related to your condition (if any)</strong>
            <CheckGroup options={COMPLICATIONS} value={extra.complications} onChange={(v) => setExtra({ ...extra, complications: v })} />
            <input className="inline-input" maxLength={500} value={extra.complications.other} onChange={(e) => setExtra({ ...extra, complications: { ...extra.complications, other: e.target.value } })} placeholder="Other complication (optional)" />
          </div>
          <div className="question">
            <strong>Family history of chronic disease</strong>
            <CheckGroup options={FAMILY} value={extra.family} onChange={(v) => setExtra({ ...extra, family: v })} />
            <input className="inline-input" maxLength={500} value={extra.family.other} onChange={(e) => setExtra({ ...extra, family: { ...extra.family, other: e.target.value } })} placeholder="Other (optional)" />
          </div>
          <div className="form-grid">
            <div className="field full-row"><span>Anything else we should know?</span><textarea rows={2} maxLength={5000} value={extra.additional_notes} onChange={(e) => setExtra({ ...extra, additional_notes: e.target.value })} /></div>
          </div>
        </>}

        <div className="hp-nav">
          {step > 0 ? <button type="button" className="btn btn-secondary" onClick={back}><ArrowLeft size={16} /> Back</button> : <span />}
          {last
            ? <button type="button" className="btn btn-primary" disabled={saving} onClick={finish}><Check size={16} /> {saving ? "Saving…" : "Finish"}</button>
            : <button type="button" className="btn btn-primary" onClick={next}>Continue <ArrowRight size={16} /></button>}
        </div>
      </div>
    </div>
  );
}
