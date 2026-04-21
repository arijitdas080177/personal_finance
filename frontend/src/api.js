const BASE = "http://localhost:8000";

export async function fetchIncome(month, year) {
  const params = new URLSearchParams();
  if (month) params.set("month", month);
  if (year) params.set("year", year);
  const res = await fetch(`${BASE}/income?${params}`);
  if (!res.ok) throw new Error("Failed to fetch income");
  return res.json();
}

export async function createIncome(data) {
  const res = await fetch(`${BASE}/income`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create income entry");
  return res.json();
}

export async function deleteIncome(id) {
  const res = await fetch(`${BASE}/income/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete income entry");
}

export async function fetchSummary(year) {
  const params = year ? `?year=${year}` : "";
  const res = await fetch(`${BASE}/income/summary${params}`);
  if (!res.ok) throw new Error("Failed to fetch summary");
  return res.json();
}
