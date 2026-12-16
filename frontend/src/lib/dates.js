// Date helpers. The whole app works in Nepal time (Asia/Kathmandu), like the backend.
const TZ = "Asia/Kathmandu";

export function nowKtm() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date()).map((p) => [p.type, p.value])
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    seconds: Number(parts.hour) * 3600 + Number(parts.minute) * 60 + Number(parts.second),
  };
}

export const todayKtm = () => nowKtm().date;

// "HH:MM[:SS]" -> seconds since midnight
export function timeToSeconds(value) {
  const m = String(value || "").match(/^(\d{2}):(\d{2})(?::(\d{2}))?/);
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3] || 0) : 0;
}

// "2020-03-15" -> "6 years, 9 months"  (calculated automatically, never stored)
export function durationSince(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr || "")) return "";
  const [y, m, d] = dateStr.split("-").map(Number);
  const [ty, tm, td] = todayKtm().split("-").map(Number);
  let months = (ty - y) * 12 + (tm - m);
  if (td < d) months -= 1;
  if (months < 0) return "";
  if (months < 1) return "Less than a month";
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const out = [];
  if (years) out.push(`${years} year${years > 1 ? "s" : ""}`);
  if (rest) out.push(`${rest} month${rest > 1 ? "s" : ""}`);
  return out.join(", ");
}
