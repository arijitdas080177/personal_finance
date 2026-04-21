/**
 * F-01 – F-06: AddIncomeForm component tests
 */
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi, describe, it, expect, beforeEach } from "vitest";
import AddIncomeForm from "../../frontend/src/components/AddIncomeForm.jsx";

// Mock the api module so tests never hit a real server
vi.mock("../../frontend/src/api.js", () => ({
  createIncome: vi.fn(),
}));

import { createIncome } from "../../frontend/src/api.js";

describe("AddIncomeForm", () => {
  const onAdded = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // F-01: all expected fields render
  it("renders all form fields and the submit button", () => {
    render(<AddIncomeForm onAdded={onAdded} />);
    expect(screen.getByRole("spinbutton", { name: /amount/i })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /source/i })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: /category/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/date/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /add income/i })).toBeInTheDocument();
  });

  // F-05: category dropdown has exactly the three expected options
  it("category dropdown contains Personal, food, and travel", () => {
    render(<AddIncomeForm onAdded={onAdded} />);
    const select = screen.getByRole("combobox", { name: /category/i });
    const options = Array.from(select.options).map((o) => o.value);
    expect(options).toEqual(["Personal", "food", "travel"]);
  });

  // F-05: Personal is the default selection
  it("defaults category to Personal", () => {
    render(<AddIncomeForm onAdded={onAdded} />);
    expect(screen.getByRole("combobox", { name: /category/i })).toHaveValue("Personal");
  });

  // F-02: submitting with empty amount shows validation error without calling the API
  it("shows error and does not call API when amount is empty", async () => {
    render(<AddIncomeForm onAdded={onAdded} />);
    await userEvent.type(screen.getByRole("textbox", { name: /source/i }), "Salary");
    fireEvent.click(screen.getByRole("button", { name: /add income/i }));
    expect(await screen.findByText(/amount and source are required/i)).toBeInTheDocument();
    expect(createIncome).not.toHaveBeenCalled();
  });

  // F-03: submitting with empty source shows validation error
  it("shows error and does not call API when source is empty", async () => {
    render(<AddIncomeForm onAdded={onAdded} />);
    await userEvent.type(screen.getByRole("spinbutton", { name: /amount/i }), "100");
    fireEvent.click(screen.getByRole("button", { name: /add income/i }));
    expect(await screen.findByText(/amount and source are required/i)).toBeInTheDocument();
    expect(createIncome).not.toHaveBeenCalled();
  });

  // F-04: successful submit calls createIncome with correct payload and clears the form
  it("calls createIncome and resets form on successful submit", async () => {
    createIncome.mockResolvedValueOnce({ id: 1, amount: 100, source: "Salary" });
    render(<AddIncomeForm onAdded={onAdded} />);

    await userEvent.type(screen.getByRole("spinbutton", { name: /amount/i }), "100");
    await userEvent.type(screen.getByRole("textbox", { name: /source/i }), "Salary");
    fireEvent.click(screen.getByRole("button", { name: /add income/i }));

    await waitFor(() => expect(createIncome).toHaveBeenCalledOnce());
    const [payload] = createIncome.mock.calls[0];
    expect(payload.amount).toBe(100);
    expect(payload.source).toBe("Salary");
    expect(onAdded).toHaveBeenCalledOnce();

    // Form is cleared after success
    expect(screen.getByRole("spinbutton", { name: /amount/i })).toHaveValue(null);
    expect(screen.getByRole("textbox", { name: /source/i })).toHaveValue("");
  });

  // F-06: API failure shows the error message to the user
  it("displays error message when createIncome rejects", async () => {
    createIncome.mockRejectedValueOnce(new Error("Network error"));
    render(<AddIncomeForm onAdded={onAdded} />);

    await userEvent.type(screen.getByRole("spinbutton", { name: /amount/i }), "100");
    await userEvent.type(screen.getByRole("textbox", { name: /source/i }), "Salary");
    fireEvent.click(screen.getByRole("button", { name: /add income/i }));

    expect(await screen.findByText(/network error/i)).toBeInTheDocument();
    expect(onAdded).not.toHaveBeenCalled();
  });

  // Usability: submit button is disabled while the request is in-flight
  it("disables submit button while loading", async () => {
    let resolve;
    createIncome.mockReturnValueOnce(new Promise((r) => { resolve = r; }));
    render(<AddIncomeForm onAdded={onAdded} />);

    await userEvent.type(screen.getByRole("spinbutton", { name: /amount/i }), "100");
    await userEvent.type(screen.getByRole("textbox", { name: /source/i }), "Salary");
    fireEvent.click(screen.getByRole("button", { name: /add income/i }));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: /saving/i })).toBeDisabled()
    );
    await act(async () => { resolve({ id: 1, amount: 100, source: "Salary" }); });
  });
});
