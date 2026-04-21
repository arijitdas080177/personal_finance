import { deleteIncome } from "../api";

export default function IncomeList({ entries, onDeleted }) {
  async function handleDelete(id) {
    await deleteIncome(id);
    onDeleted();
  }

  if (!entries.length) {
    return <p className="empty">No income entries yet. Add one above!</p>;
  }

  return (
    <div className="income-list">
      <h2>Income Entries</h2>
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Source</th>
            <th>Category</th>
            <th>Amount</th>
            <th>Notes</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {entries.map((e) => (
            <tr key={e.id}>
              <td>{e.date}</td>
              <td>{e.source}</td>
              <td>{e.category}</td>
              <td>${e.amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}</td>
              <td>{e.notes || "—"}</td>
              <td>
                <button className="delete-btn" onClick={() => handleDelete(e.id)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
