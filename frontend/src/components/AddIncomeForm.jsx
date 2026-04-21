import { useState } from "react";
import { createIncome } from "../api";

const today = new Date().toISOString().split("T")[0];

export default function AddIncomeForm({ onAdded }) {
  const [form, setForm] = useState({
    amount: "",
    source: "",
    category: "Personal",
    date: today,
    notes: "",
  });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    if (!form.amount || !form.source) {
      setError("Amount and source are required.");
      return;
    }
    setLoading(true);
    try {
      await createIncome({ ...form, amount: parseFloat(form.amount) });
      setForm({ amount: "", source: "", category: "General", date: today, notes: "" });
      onAdded();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="add-form">
      <h2>Add Income</h2>
      {error && <p className="error">{error}</p>}
      <div className="form-row">
        <label>
          Amount ($)
          <input
            name="amount"
            type="number"
            min="0.01"
            step="0.01"
            placeholder="0.00"
            value={form.amount}
            onChange={handleChange}
            required
          />
        </label>
        <label>
          Source
          <input
            name="source"
            type="text"
            placeholder="e.g. Salary"
            value={form.source}
            onChange={handleChange}
            required
          />
        </label>
        <label>
          Category
          <select name="category" value={form.category} onChange={handleChange}>
            <option value="Personal">Personal</option>
            <option value="food">food</option>
            <option value="travel">travel</option>
          </select>
        </label>
        <label>
          Date
          <input name="date" type="date" value={form.date} onChange={handleChange} required />
        </label>
      </div>
      <label className="full-width">
        Notes (optional)
        <input
          name="notes"
          type="text"
          placeholder="Any extra details"
          value={form.notes}
          onChange={handleChange}
        />
      </label>
      <button type="submit" disabled={loading}>
        {loading ? "Saving…" : "Add Income"}
      </button>
    </form>
  );
}
