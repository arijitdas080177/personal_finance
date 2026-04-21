/**
 * F-07 – F-09: IncomeList component tests
 */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi, describe, it, expect, beforeEach } from "vitest";
import IncomeList from "../../frontend/src/components/IncomeList.jsx";

vi.mock("../../frontend/src/api.js", () => ({
  deleteIncome: vi.fn(),
}));

import { deleteIncome } from "../../frontend/src/api.js";

const ENTRIES = [
  { id: 1, amount: 5000, source: "Salary",    category: "Personal", date: "2026-04-01", notes: null },
  { id: 2, amount: 1200, source: "Freelance", category: "travel",   date: "2026-03-20", notes: "project X" },
];

describe("IncomeList", () => {
  const onDeleted = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // F-07: empty state message when no entries
  it("shows empty-state message when entries array is empty", () => {
    render(<IncomeList entries={[]} onDeleted={onDeleted} />);
    expect(screen.getByText(/no income entries yet/i)).toBeInTheDocument();
  });

  // F-07: empty state must not render a table
  it("does not render a table when entries is empty", () => {
    render(<IncomeList entries={[]} onDeleted={onDeleted} />);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  // F-08: renders one row per entry
  it("renders a row for each entry", () => {
    render(<IncomeList entries={ENTRIES} onDeleted={onDeleted} />);
    const rows = screen.getAllByRole("row");
    // 1 header row + 2 data rows
    expect(rows).toHaveLength(3);
  });

  // F-08: entry values appear in the table
  it("displays source, category and formatted amount", () => {
    render(<IncomeList entries={ENTRIES} onDeleted={onDeleted} />);
    expect(screen.getByText("Salary")).toBeInTheDocument();
    expect(screen.getByText("Personal")).toBeInTheDocument();
    expect(screen.getByText("$5,000.00")).toBeInTheDocument();
  });

  // F-08: notes are shown when present; em dash when absent
  it("shows notes text when present and em dash when null", () => {
    render(<IncomeList entries={ENTRIES} onDeleted={onDeleted} />);
    expect(screen.getByText("project X")).toBeInTheDocument();
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  // F-09: clicking Delete calls deleteIncome with the right id
  it("calls deleteIncome with the entry id when Delete is clicked", async () => {
    deleteIncome.mockResolvedValueOnce(undefined);
    render(<IncomeList entries={ENTRIES} onDeleted={onDeleted} />);

    const deleteButtons = screen.getAllByRole("button", { name: /delete/i });
    await userEvent.click(deleteButtons[0]);

    await waitFor(() => expect(deleteIncome).toHaveBeenCalledWith(ENTRIES[0].id));
  });

  // F-09: onDeleted callback fires after successful delete
  it("calls onDeleted after a successful delete", async () => {
    deleteIncome.mockResolvedValueOnce(undefined);
    render(<IncomeList entries={ENTRIES} onDeleted={onDeleted} />);

    await userEvent.click(screen.getAllByRole("button", { name: /delete/i })[0]);
    await waitFor(() => expect(onDeleted).toHaveBeenCalledOnce());
  });

  // Edge: large amount rendered with correct locale formatting
  it("formats large amounts with commas", () => {
    const entry = [{ id: 3, amount: 999999.99, source: "Windfall", category: "Personal", date: "2026-01-01", notes: null }];
    render(<IncomeList entries={entry} onDeleted={onDeleted} />);
    expect(screen.getByText("$999,999.99")).toBeInTheDocument();
  });

  // Edge: XSS — stored HTML renders as text, not as actual HTML
  it("renders HTML characters in source as escaped text", () => {
    const xss = [{ id: 4, amount: 100, source: "<script>alert(1)</script>", category: "Personal", date: "2026-01-01", notes: null }];
    render(<IncomeList entries={xss} onDeleted={onDeleted} />);
    // The literal string is in the DOM; no <script> element is injected
    expect(screen.getByText("<script>alert(1)</script>")).toBeInTheDocument();
    expect(document.querySelector("script[src]")).toBeNull();
  });
});
