import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { HeartPulse } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { ConditionSelector, Field } from "../../components/common/UI";

const initial = { full_name:"", email:"", phone:"", password:"", date_of_birth:"", gender:"", blood_group:"", address:"" };
export default function Register() {
  const [form,setForm] = useState(initial); const [conditions,setConditions] = useState({ has_diabetes:false, diabetes_type:null, has_hypertension:false }); const [error,setError] = useState(""); const [success,setSuccess] = useState(""); const [loading,setLoading] = useState(false); const navigate=useNavigate();
  const change=e=>setForm({...form,[e.target.name]:e.target.value});
  const submit=async e=>{e.preventDefault();setError("");setSuccess("");if(!conditions.has_diabetes&&!conditions.has_hypertension){setError("Please select at least one condition: diabetes, high blood pressure, or both.");return;}if(conditions.has_diabetes&&!conditions.diabetes_type){setError("Please choose Type 1 or Type 2 diabetes.");return;}setLoading(true);try{await api.post("/patients",{...form,conditions});setSuccess("Your account has been created. You can now sign in.");setTimeout(()=>navigate("/login"),1000);}catch(err){setError(getErrorMessage(err));}finally{setLoading(false);}};
  return <div className="auth-page register-page"><section className="auth-aside"><div className="auth-brand"><div className="brand-mark"><HeartPulse size={23}/></div><strong>CareTrack</strong></div><div className="auth-message"><span className="eyebrow">GET STARTED</span><h1>Your health records,<br/>organised securely.</h1><p>Create a patient account to record readings, manage reminders and access your health summaries.</p></div><div className="auth-aside-foot">Your health information remains private to your account.</div></section><section className="auth-main"><div className="auth-card register-card"><span className="eyebrow">PATIENT REGISTRATION</span><h2>Create your account</h2><p className="auth-subtitle">Fields marked with * are required.</p>{error&&<div className="form-alert">{error}</div>}{success&&<div className="form-success">{success}</div>}
    <form onSubmit={submit} className="form-grid">
      <Field label="Full name" required><input name="full_name" value={form.full_name} onChange={change} required/></Field>
      <Field label="Email address" required><input type="email" name="email" value={form.email} onChange={change} required/></Field>
      <Field label="Password" required><input type="password" name="password" minLength="8" value={form.password} onChange={change} required/></Field>
      <Field label="Phone"><input name="phone" value={form.phone} onChange={change}/></Field>
      <Field label="Date of birth"><input type="date" name="date_of_birth" value={form.date_of_birth} onChange={change}/></Field>
      <Field label="Gender"><select name="gender" value={form.gender} onChange={change}><option value="">Select</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option><option value="prefer_not_to_say">Prefer not to say</option></select></Field>
      <Field label="Blood group"><select name="blood_group" value={form.blood_group} onChange={change}><option value="">Select</option>{["A+","A-","B+","B-","AB+","AB-","O+","O-"].map(x=><option key={x}>{x}</option>)}</select></Field>
      <Field label="Address"><input name="address" value={form.address} onChange={change}/></Field>
      <div className="form-section"><h3>Your health conditions <b className="required">*</b></h3><p>Select the condition(s) you are managing. This decides which readings we show you.</p><ConditionSelector value={conditions} onChange={setConditions}/></div>
      <div className="form-actions"><button className="btn btn-primary" disabled={loading}>{loading?"Creating account…":"Create account"}</button><Link className="btn btn-secondary" to="/login">Back to sign in</Link></div>
    </form></div></section></div>;
}
