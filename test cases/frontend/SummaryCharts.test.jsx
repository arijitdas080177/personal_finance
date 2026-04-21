/**
 * F-10 – F-11: SummaryCharts component tests
 *
 * Recharts uses its own React instance (resolved from frontend/node_modules/react
 * via CJS, which bypasses Vite alias transforms). Mocking it here keeps the tests
 * in our own React context and avoids the dual-React "Invalid hook call" crash.
 * We're testing our component's logic, not recharts itself.
 */
import { render, screen, waitFor } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach } from "vitest";
import SummaryCharts from "../../frontend/src/components/SummaryCharts.jsx";

vi.mock("recharts", () => ({
  ResponsiveContainer: ({ children }) => <div>{children}</div>,
  BarChart: ({ children }) => <div data-testid="bar-chart">{children}</div>,
  Bar: () => null,
  XAxis: () => null,
  YAxis: () => null,
  Tooltip: () => null,
  PieChart: ({ children }) => <div data-testid="pie-chart">{children}</div>,
  Pie: () => null,
  Cell: () => null,
  Legend: () => null,
}));

vi.mock("../../frontend/src/api.js", () => ({
  fetchSummary: vi.fn(),
}));

import { fetchSummary } from "../../frontend/src/api.js";

const EMPTY_SUMMARY = { by_month: [], by_category: [] };

const FULL_SUMMARY = {
  by_month: [
    { month: "2026-01", total: 5000 },
    { month: "2026-03", total: 1200 },
  ],
  by_category: [
    { category: "Personal", total: 5000 },
    { category: "travel",   total: 1200 },
  ],
};

describe("SummaryCharts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // Before API resolves, component renders nothing (null)
  it("renders nothing while data is loading", () => {
    fetchSummary.mockReturnValueOnce(new Promise(() => {})); // never resolves
    const { container } = render(<SummaryCharts refreshKey={0} />);
    expect(container.firstChild).toBeNull();
  });

  // F-10: empty summary → shows the empty-state message
  it("shows empty-state message when summary has no data", async () => {
    fetchSummary.mockResolvedValueOnce(EMPTY_SUMMARY);
    render(<SummaryCharts refreshKey={0} />);
    expect(await screen.findByText(/add income to see charts/i)).toBeInTheDocument();
  });

  // F-11: non-empty summary → section heading appears
  it("renders the Summary heading when data is present", async () => {
    fetchSummary.mockResolvedValueOnce(FULL_SUMMARY);
    render(<SummaryCharts refreshKey={0} />);
    expect(await screen.findByText(/summary/i)).toBeInTheDocument();
  });

  // F-11: bar chart heading is visible
  it("renders the Monthly Income chart heading", async () => {
    fetchSummary.mockResolvedValueOnce(FULL_SUMMARY);
    render(<SummaryCharts refreshKey={0} />);
    expect(await screen.findByText(/monthly income/i)).toBeInTheDocument();
  });

  // F-11: pie chart heading is visible
  it("renders the By Category chart heading", async () => {
    fetchSummary.mockResolvedValueOnce(FULL_SUMMARY);
    render(<SummaryCharts refreshKey={0} />);
    expect(await screen.findByText(/by category/i)).toBeInTheDocument();
  });

  // Re-fetches when refreshKey changes
  it("calls fetchSummary again when refreshKey changes", async () => {
    fetchSummary.mockResolvedValue(FULL_SUMMARY);
    const { rerender } = render(<SummaryCharts refreshKey={0} />);
    await screen.findByText(/monthly income/i);

    rerender(<SummaryCharts refreshKey={1} />);
    await waitFor(() => expect(fetchSummary).toHaveBeenCalledTimes(2));
  });

  // Edge: only monthly data (no categories)
  it("shows bar chart even when category data is empty", async () => {
    fetchSummary.mockResolvedValueOnce({ by_month: [{ month: "2026-04", total: 100 }], by_category: [] });
    render(<SummaryCharts refreshKey={0} />);
    expect(await screen.findByText(/monthly income/i)).toBeInTheDocument();
    expect(screen.queryByText(/by category/i)).not.toBeInTheDocument();
  });

  // Edge: only category data (no monthly data)
  it("shows pie chart even when monthly data is empty", async () => {
    fetchSummary.mockResolvedValueOnce({ by_month: [], by_category: [{ category: "food", total: 50 }] });
    render(<SummaryCharts refreshKey={0} />);
    expect(await screen.findByText(/by category/i)).toBeInTheDocument();
    expect(screen.queryByText(/monthly income/i)).not.toBeInTheDocument();
  });
});
