import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FlaskConical } from "lucide-react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { Card, EmptyState, StatCard } from "../common/UI";

const monthLabel = (date) => new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { month: "short", year: "2-digit" });

// Line chart of HbA1c results over time (records may be in any order).
export function Hba1cChart({ records, target = 7 }) {
  const data = [...records].sort((a, b) => a.test_date.localeCompare(b.test_date))
    .map((r) => ({ date: monthLabel(r.test_date), value: r.hba1c_value }));
  if (data.length < 2) {
    return <EmptyState title="Not enough results for a trend yet" detail="Add at least two HbA1c results to see how your values change over time."/>;
  }
  const max = Math.max(10, Math.ceil(Math.max(...data.map((d) => d.value))) + 1);
  const min = Math.min(5, Math.floor(Math.min(...data.map((d) => d.value))) - 1);
  return (
    <div className="chart-box" role="img" aria-label="HbA1c results over time">
      <ResponsiveContainer width="100%" height={250}>
        <LineChart data={data} margin={{ top: 10, right: 16, left: -8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false}/>
          <XAxis dataKey="date" tickLine={false} axisLine={false}/>
          <YAxis domain={[min, max]} tickLine={false} axisLine={false} unit="%"/>
          <Tooltip formatter={(v) => [`${v}%`, "HbA1c"]}/>
          <ReferenceLine y={target} stroke="#c07a1b" strokeDasharray="5 4" label={{ value: `${target}% general target`, position: "insideTopRight", fill: "#a35a00", fontSize: 11 }}/>
          <Line type="monotone" dataKey="value" name="HbA1c" stroke="#2563a6" strokeWidth={2.6} dot={{ r: 4 }}/>
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

// Loads the patient's HbA1c overview. Returns null for patients without diabetes.
function useHba1cOverview() {
  const { profile } = useAuth();
  const patientId = profile?.patient_id;
  const diabetic = Boolean(profile?.conditions?.has_diabetes);
  const [overview, setOverview] = useState(null);

  useEffect(() => {
    if (!patientId || !diabetic) return undefined;
    let cancelled = false;
    api.get(`/medical-records/patients/${patientId}/hba1c`)
      .then(({ data }) => { if (!cancelled) setOverview(data.data); })
      .catch(() => { if (!cancelled) setOverview(null); });
    return () => { cancelled = true; };
  }, [patientId, diabetic]);

  return diabetic ? overview : null;
}

// Used on the Health Trends page
export function Hba1cTrendCard() {
  const overview = useHba1cOverview();
  if (!overview) return null;
  return (
    <Card title="HbA1c trend" subtitle="Laboratory results over the long term" action={<Link className="text-link" to="/hba1c">Open HbA1c</Link>}>
      <Hba1cChart records={overview.records}/>
    </Card>
  );
}

// Small summary card used on the dashboard
export function Hba1cDashboardCard() {
  const overview = useHba1cOverview();
  if (!overview) return null;
  const { latest, next_test: next, above_general_target: above } = overview.summary;

  let detail = "Add your first laboratory result";
  if (latest) {
    detail = above ? "Above the 7% general target" : "At or below the 7% general target";
    if (next?.status === "overdue") detail += " · next test overdue";
    else if (next?.status === "due_soon") detail += ` · next test in ${next.days_until} day${next.days_until === 1 ? "" : "s"}`;
  }
  return (
    <Link to="/hba1c" className="stat-link" aria-label="Open HbA1c monitoring">
      <StatCard label="Latest HbA1c" value={latest ? `${latest.hba1c_value.toFixed(1)}%` : "—"} detail={detail} icon={FlaskConical} tone={next?.status === "overdue" ? "red" : above ? "amber" : "teal"}/>
    </Link>
  );
}
