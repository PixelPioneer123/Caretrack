// Medication alarm helpers: sound, browser notifications and the on/off preference.
// Browsers only allow sound after the user has clicked/typed once on the page, so
// unlockAudio() is called on the first interaction.
const PREF_KEY = "caretrack_alarms_enabled";

export const alarmsEnabled = () => localStorage.getItem(PREF_KEY) !== "off";
export const setAlarmsEnabled = (on) => localStorage.setItem(PREF_KEY, on ? "on" : "off");

let ctx = null;

export function unlockAudio() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = ctx || new AC();
    if (ctx.state === "suspended") ctx.resume();
  } catch { /* sound is optional */ }
}

function beep(startAt, duration, frequency) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "square";
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(0.25, startAt + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startAt);
  osc.stop(startAt + duration + 0.05);
}

// Rings (three beeps every 2 seconds) until the returned stop() function is called.
// Stops by itself after 90 seconds so a forgotten tab does not beep all day.
export function startAlarmSound() {
  unlockAudio();
  let stopped = false;
  const ring = () => {
    if (stopped || !ctx) return;
    try {
      const t = ctx.currentTime;
      [0, 0.35, 0.7].forEach((offset) => beep(t + offset, 0.22, 880));
    } catch { /* ignore */ }
  };
  ring();
  const interval = setInterval(ring, 2000);
  const timeout = setTimeout(() => stop(), 90000);
  function stop() {
    stopped = true;
    clearInterval(interval);
    clearTimeout(timeout);
  }
  return stop;
}

export const notificationState = () => ("Notification" in window ? Notification.permission : "unsupported");

export async function requestNotificationPermission() {
  if (!("Notification" in window)) return "unsupported";
  if (Notification.permission === "default") return await Notification.requestPermission();
  return Notification.permission;
}

export function showSystemNotification(title, body) {
  try {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(title, { body, tag: "caretrack-dose", requireInteraction: true });
    }
  } catch { /* ignore */ }
}
