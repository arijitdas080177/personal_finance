import { useEffect, useState, useCallback } from "react";
import { fetchIncome } from "./api";
import AddIncomeForm from "./components/AddIncomeForm";
import IncomeList from "./components/IncomeList";
import SummaryCharts from "./components/SummaryCharts";
import "./App.css";

export default function App() {
  const [entries, setEntries] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    fetchIncome().then(setEntries).catch(console.error);
  }, [refreshKey]);

  return (
    <div className="app">
      <header>
        <h1>Personal Finance</h1>
      </header>
      <main>
        <AddIncomeForm onAdded={refresh} />
        <SummaryCharts refreshKey={refreshKey} />
        <IncomeList entries={entries} onDeleted={refresh} />
      </main>
    </div>
  );
}
