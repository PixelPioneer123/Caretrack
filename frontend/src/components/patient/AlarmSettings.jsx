import { useState } from "react";
import { BellRing, CalendarPlus, Volume2 } from "lucide-react";
import { Card } from "../common/UI";
import { getErrorMessage } from "../../services/api";
import { alarmsEnabled, notificationState, requestNotificationPermission, setAlarmsEnabled, unlockAudio } from "../../lib/alarm";
import { exportReminderCalendar } from "../../lib/ics";

// Alarm controls: on/off, browser notifications, test, and "add to phone calendar".
export default function AlarmSettings({ patientId }) {
  const [on, setOn] = useState(alarmsEnabled());
  const [permission, setPermission] = useState(notificationState());
  const [note, setNote] = useState("");

  const toggle = (e) => { setOn(e.target.checked); setAlarmsEnabled(e.target.checked); };
  const enableNotifications = async () => setPermission(await requestNotificationPermission());
  const test = () => { unlockAudio(); window.dispatchEvent(new Event("caretrack:test-alarm")); };
  const calendar = async () => {
    setNote("");
    try {
      const count = await exportReminderCalendar(patientId);
      setNote(count ? `Downloaded ${count} daily reminder${count > 1 ? "s" : ""}. Open the file on your phone or computer to add them to your calendar.` : "You have no active medication reminders to export yet.");
    } catch (e) { setNote(getErrorMessage(e)); }
  };

  return (
    <Card title="Alarms" subtitle="How you are reminded about your doses" className="alarm-settings">
      <label className="switch-row">
        <input type="checkbox" checked={on} onChange={toggle}/>
        <span><strong>Ring an alarm when a dose is due</strong><small>Plays a sound and shows a pop-up while CareTrack is open in your browser.</small></span>
      </label>
      <div className="alarm-buttons">
        <button type="button" className="btn btn-secondary btn-sm" onClick={test}><Volume2 size={15}/> Test alarm</button>
        {permission === "default" && <button type="button" className="btn btn-secondary btn-sm" onClick={enableNotifications}><BellRing size={15}/> Enable browser notifications</button>}
        {permission === "granted" && <span className="chip">Browser notifications on</span>}
        {permission === "denied" && <span className="chip chip-warn">Notifications blocked in browser settings</span>}
        <button type="button" className="btn btn-secondary btn-sm" onClick={calendar}><CalendarPlus size={15}/> Add to phone calendar</button>
      </div>
      <small className="muted-copy">A website can only ring while it is open. To be reminded when CareTrack is closed, add the reminders to your phone calendar — your phone will then ring its own alarm at each dose time.</small>
      {note && <p className="alarm-note-line">{note}</p>}
    </Card>
  );
}
