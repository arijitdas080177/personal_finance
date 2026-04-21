import { useEffect, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import { fetchSummary } from "../api";

const COLORS = ["#6366f1", "#22d3ee", "#f59e0b", "#10b981", "#f43f5e", "#a78bfa"];

export default function SummaryCharts({ refreshKey }) {
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    fetchSummary().then(setSummary).catch(console.error);
  }, [refreshKey]);

  if (!summary) return null;

  const hasData = summary.by_month.length > 0 || summary.by_category.length > 0;
  if (!hasData) return <p className="empty">Add income to see charts.</p>;

  const monthlyData = summary.by_month.map((m) => ({
    name: m.month,
    total: m.total,
  }));

  return (
    <div className="charts">
      <h2>Summary ({new Date().getFullYear()})</h2>
      <div className="chart-row">
        {summary.by_month.length > 0 && (
          <div className="chart-box">
            <h3>Monthly Income</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={monthlyData}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tickFormatter={(v) => `$${v.toLocaleString()}`} width={80} />
                <Tooltip formatter={(v) => `$${v.toLocaleString("en-US", { minimumFractionDigits: 2 })}`} />
                <Bar dataKey="total" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
        {summary.by_category.length > 0 && (
          <div className="chart-box">
            <h3>By Category</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={summary.by_category}
                  dataKey="total"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={({ category, percent }) =>
                    `${category} ${(percent * 100).toFixed(0)}%`
                  }
                >
                  {summary.by_category.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Legend />
                <Tooltip formatter={(v) => `$${v.toLocaleString("en-US", { minimumFractionDigits: 2 })}`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
