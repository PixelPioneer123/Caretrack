import { useCallback, useEffect, useRef, useState } from "react";
import { BellRing, Check, Clock, SkipForward } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { nowKtm, timeToSeconds } from "../../lib/dates";
import { alarmsEnabled, showSystemNotification, startAlarmSound, unlockAudio } from "../../lib/alarm";

const FIRED_KEY = "caretrack_alarms_fired";
const GRACE_SECONDS = 30 * 60;   // same 30-minute grace period the backend uses
const SNOOZE_MINUTES = 10;

const readFired = (date) => {
  try {
    const stored = JSON.parse(localStorage.getItem(FIRED_KEY) || "{}");
    return stored.date === date ? stored.keys || [] : [];
  } catch { return []; }
};
const writeFired = (date, keys) => {
  try { localStorage.setItem(FIRED_KEY, JSON.stringify({ date, keys })); } catch { /* ignore */ }
};

// Rings a medication alarm (sound + pop-up + browser notification) when a dose is due.
// It works while CareTrack is open in a browser tab. For alarms when the website is
// closed, use "Add to phone calendar" on the Reminders page.
export default function ReminderAlarm() {
  const { profile } = useAuth();
  const patientId = profile?.patient_id;
  const [reminders, setReminders] = useState([]);
  const [queue, setQueue] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const snoozed = useRef(new Map());

  const load = useCallback(async () => {
    if (!patientId) return;
    try {
      const { data } = await api.get(`/medical-records/patients/${patientId}/medication-reminders`);
      setReminders(data.data || []);
    } catch { /* the alarm is a convenience; ignore network errors */ }
  }, [patientId]);

  useEffect(() => {
    load();
    const id = setInterval(load, 60000);
    window.addEventListener("caretrack:reminders-changed", load);
    return () => { clearInterval(id); window.removeEventListener("caretrack:reminders-changed", load); };
  }, [load]);

  // Browsers allow sound only after the first click/key press
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => { window.removeEventListener("pointerdown", unlock); window.removeEventListener("keydown", unlock); };
  }, []);

  // "Test alarm" button on the Reminders page
  useEffect(() => {
    const onTest = () => setQueue((q) => (q.some((a) => a.test) ? q : [...q, {
      key: "test", test: true, medicine_name: "Test alarm", dosage: "This is how your reminder will look and sound",
      scheduled_time: "00:00:00",
    }]));
    window.addEventListener("caretrack:test-alarm", onTest);
    return () => window.removeEventListener("caretrack:test-alarm", onTest);
  }, []);

  // Drop queued alarms for doses that were already recorded somewhere else
  useEffect(() => {
    setQueue((q) => q.filter((a) => a.test || reminders.some((r) => r.schedule_id === a.schedule_id && ["upcoming", "due"].includes(r.status))));
  }, [reminders]);

  // Every 15 seconds: is any dose due now?
  useEffect(() => {
    const check = () => {
      if (!alarmsEnabled()) return;
      const { date, seconds } = nowKtm();
      const fired = readFired(date);
      const due = [];

      for (const r of reminders) {
        if (r.scheduled_date !== date || !["upcoming", "due"].includes(r.status)) continue;
        const key = String(r.schedule_id);
        const scheduled = timeToSeconds(r.scheduled_time);
        const snoozeUntil = snoozed.current.get(key);
        const ringNow = snoozeUntil
          ? Date.now() >= snoozeUntil
          : seconds >= scheduled && seconds - scheduled <= GRACE_SECONDS && !fired.includes(key);
        if (ringNow) due.push({ ...r, key });
      }

      if (due.length) {
        due.forEach((d) => snoozed.current.delete(d.key));
        writeFired(date, [...new Set([...fired, ...due.map((d) => d.key)])]);
        setQueue((q) => {
          const have = new Set(q.map((x) => x.key));
          const add = due.filter((d) => !have.has(d.key));
          return add.length ? [...q, ...add] : q;
        });
      }
    };
    check();
    const id = setInterval(check, 15000);
    return () => clearInterval(id);
  }, [reminders]);

  const current = queue[0];
  const currentKey = current?.key;

  // Sound + notification while an alarm is showing
  useEffect(() => {
    if (!current) return undefined;
    const stop = startAlarmSound();
    showSystemNotification(`Time for ${current.medicine_name}`, `${current.dosage || ""} · ${String(current.scheduled_time).slice(0, 5)}`);
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentKey]);

  if (!current) return null;

  const finish = () => { setQueue((q) => q.slice(1)); setError(""); };

  const record = async (status) => {
    if (current.test) { finish(); return; }
    setBusy(true); setError("");
    try {
      await api.post(`/medical-records/patients/${patientId}/medication-schedules/${current.schedule_id}/log`, { dose_status: status, notes: "" });
    } catch (e) {
      if (e?.response?.status !== 409) { setError(getErrorMessage(e)); setBusy(false); return; }
    }
    setBusy(false);
    finish();
    window.dispatchEvent(new Event("caretrack:reminders-changed"));
  };

  const snooze = () => {
    if (!current.test) snoozed.current.set(current.key, Date.now() + SNOOZE_MINUTES * 60000);
    finish();
  };

  return (
    <div className="alarm-overlay" role="alertdialog" aria-modal="true" aria-labelledby="alarm-title" aria-describedby="alarm-desc">
      <div className="alarm-card">
        <div className="alarm-icon"><BellRing size={34}/></div>
        <span className="alarm-eyebrow">MEDICATION REMINDER</span>
        <h2 id="alarm-title">{current.test ? "Test alarm" : `Time to take ${current.medicine_name}`}</h2>
        <p id="alarm-desc">{current.test ? current.dosage : `${current.dosage || ""}${current.frequency ? ` · ${current.frequency}` : ""}`}</p>
        {!current.test && <div className="alarm-time"><Clock size={16}/> Scheduled for {String(current.scheduled_time).slice(0, 5)}</div>}
        {current.instructions && <p className="alarm-note">{current.instructions}</p>}
        {error && <div className="form-alert">{error}</div>}
        <div className="alarm-actions">
          <button className="btn btn-primary" disabled={busy} onClick={() => record("taken")}><Check size={17}/> {current.test ? "Dismiss" : "I took it"}</button>
          <button className="btn btn-secondary" disabled={busy} onClick={snooze}><Clock size={17}/> Snooze {SNOOZE_MINUTES} min</button>
          {!current.test && <button className="btn btn-secondary" disabled={busy} onClick={() => record("skipped")}><SkipForward size={17}/> Skip</button>}
        </div>
        {queue.length > 1 && <small className="alarm-more">{queue.length - 1} more reminder{queue.length > 2 ? "s" : ""} waiting</small>}
      </div>
    </div>
  );
}
