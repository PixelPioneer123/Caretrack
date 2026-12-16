import api from "../services/api";
import { todayKtm } from "./dates";

// Builds an iCalendar (.ics) file with a repeating event + alarm for every active dose time.
// Phones/computers import it into their own calendar, so the alarm rings even when this
// website is closed. Times are "floating" (the device's own local time).
const pad = (n) => String(n).padStart(2, "0");
const compactDate = (d) => d.replaceAll("-", "");
const escapeText = (s) => String(s ?? "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

function fold(line) {
  const parts = [];
  let rest = line;
  while (rest.length > 73) { parts.push(rest.slice(0, 73)); rest = " " + rest.slice(73); }
  parts.push(rest);
  return parts.join("\r\n");
}

export function buildCalendar(records, schedules) {
  const today = todayKtm();
  const recordById = new Map(records.map((r) => [r.medication_record_id, r]));
  const now = new Date();
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;

  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//CareTrack//Medication reminders//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:CareTrack medication reminders"];
  let count = 0;

  for (const s of schedules) {
    const record = recordById.get(s.medication_record_id);
    if (!record || record.medication_status !== "active" || !s.is_active) continue;

    const startDay = String(record.start_date).slice(0, 10) > today ? String(record.start_date).slice(0, 10) : today;
    if (record.end_date && String(record.end_date).slice(0, 10) < today) continue;
    const [hh, mm] = String(s.scheduled_time).split(":");
    const title = `Take ${s.medicine_name}${s.dosage ? ` (${s.dosage})` : ""}`;

    lines.push(
      "BEGIN:VEVENT",
      `UID:caretrack-schedule-${s.schedule_id}@caretrack.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${compactDate(startDay)}T${hh}${mm}00`,
      "DURATION:PT10M",
      record.end_date ? `RRULE:FREQ=DAILY;UNTIL=${compactDate(String(record.end_date).slice(0, 10))}T235959` : "RRULE:FREQ=DAILY",
      fold(`SUMMARY:${escapeText(title)}`),
      fold(`DESCRIPTION:${escapeText(`${record.frequency || ""}${record.instructions ? ` - ${record.instructions}` : ""}`.trim() || "Medication reminder from CareTrack")}`),
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      fold(`DESCRIPTION:${escapeText(title)}`),
      "TRIGGER:PT0M",
      "END:VALARM",
      "END:VEVENT"
    );
    count++;
  }

  lines.push("END:VCALENDAR");
  return { text: lines.join("\r\n") + "\r\n", count };
}

export function downloadTextFile(text, filename, type = "text/calendar;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Fetch the patient's medicines + dose times and download the calendar file. Returns how many reminders it holds.
export async function exportReminderCalendar(patientId) {
  const [recordsRes, schedulesRes] = await Promise.all([
    api.get(`/medical-records/patients/${patientId}/medication-records`),
    api.get(`/medical-records/patients/${patientId}/medication-schedules`),
  ]);
  const { text, count } = buildCalendar(recordsRes.data.data || [], schedulesRes.data.data || []);
  if (count > 0) downloadTextFile(text, "caretrack-medication-reminders.ics");
  return count;
}
