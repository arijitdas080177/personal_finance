// E-01 – E-06: End-to-end income flows
import { test, expect, request } from "@playwright/test";

const API = "http://localhost:8000";

async function clearAllIncome() {
  const ctx = await request.newContext();
  const entries = await (await ctx.get(`${API}/income`)).json();
  for (const e of entries) {
    await ctx.delete(`${API}/income/${e.id}`);
  }
  await ctx.dispose();
}

test.beforeEach(async () => {
  await clearAllIncome();
});

// ── Helpers ──────────────────────────────────────────────────────────────────

async function fillAndSubmitForm(page, { amount, source, category, notes } = {}) {
  if (amount)   await page.getByLabel(/amount/i).fill(String(amount));
  if (source)   await page.getByLabel(/source/i).fill(source);
  if (category) await page.getByLabel(/category/i).selectOption(category);
  if (notes)    await page.getByLabel(/notes/i).fill(notes);
  await page.getByRole("button", { name: /add income/i }).click();
}

// ── Tests ────────────────────────────────────────────────────────────────────

// E-01: adding an income entry makes it appear in the list immediately
test("E-01: adding an income entry shows it in the list", async ({ page }) => {
  await page.goto("/");
  await fillAndSubmitForm(page, { amount: 3000, source: "Consulting", category: "Personal" });

  await expect(page.getByRole("cell", { name: "Consulting" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "$3,000.00" })).toBeVisible();
});

// E-01: form resets to empty after successful submit
test("E-01b: form fields are cleared after a successful submit", async ({ page }) => {
  await page.goto("/");
  await fillAndSubmitForm(page, { amount: 500, source: "Bonus", category: "food" });

  await expect(page.getByRole("cell", { name: "Bonus" })).toBeVisible();
  await expect(page.getByLabel(/amount/i)).toHaveValue("");
  await expect(page.getByLabel(/source/i)).toHaveValue("");
});

// E-02: deleting an entry removes it from the list
test("E-02: deleting an entry removes it from the list", async ({ page }) => {
  await page.goto("/");
  await fillAndSubmitForm(page, { amount: 1000, source: "SideGig", category: "travel" });
  await expect(page.getByRole("cell", { name: "SideGig" })).toBeVisible();

  await page.getByRole("button", { name: /delete/i }).first().click();

  await expect(page.getByRole("cell", { name: "SideGig" })).not.toBeVisible();
  await expect(page.getByText(/no income entries yet/i)).toBeVisible();
});

// E-03: charts appear and reflect added data
test("E-03: summary charts are visible after adding income", async ({ page }) => {
  await page.goto("/");
  await fillAndSubmitForm(page, { amount: 2500, source: "Salary", category: "Personal" });

  await expect(page.getByText(/monthly income/i)).toBeVisible();
  await expect(page.getByText(/by category/i)).toBeVisible();
});

// E-04: data persists across page reload
test("E-04: income entries persist after a full page reload", async ({ page }) => {
  await page.goto("/");
  await fillAndSubmitForm(page, { amount: 750, source: "Royalty", category: "food" });
  await expect(page.getByRole("cell", { name: "Royalty" })).toBeVisible();

  await page.reload();

  await expect(page.getByRole("cell", { name: "Royalty" })).toBeVisible();
});

// E-05: client-side validation shows error when required fields are missing
test("E-05: submitting without amount shows a validation error", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel(/source/i).fill("Salary");
  await page.getByRole("button", { name: /add income/i }).click();

  await expect(page.getByText(/amount and source are required/i)).toBeVisible();
});

test("E-05b: submitting without source shows a validation error", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel(/amount/i).fill("100");
  await page.getByRole("button", { name: /add income/i }).click();

  await expect(page.getByText(/amount and source are required/i)).toBeVisible();
});

// E-05: empty state is shown when the list is empty
test("E-05c: empty state message shown when no entries exist", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(/no income entries yet/i)).toBeVisible();
});

// E-05: category dropdown contains exactly the three valid options
test("E-05d: category dropdown has exactly three options", async ({ page }) => {
  await page.goto("/");
  const options = await page.getByLabel(/category/i).locator("option").allTextContents();
  expect(options).toEqual(["Personal", "food", "travel"]);
});

// Multiple entries: second entry appears above the first (sorted desc by date)
test("multiple entries are sorted newest-first", async ({ page }) => {
  await page.goto("/");
  await fillAndSubmitForm(page, { amount: 100, source: "Old", category: "Personal" });
  // Override date to a future date via the API to guarantee ordering
  const ctx = await request.newContext();
  await ctx.post(`${API}/income`, {
    data: { amount: 200, source: "New", category: "food", date: "2099-01-01" },
  });
  await ctx.dispose();

  await page.reload();

  const rows = page.getByRole("row");
  // Row 0 is the header; row 1 should be the newest entry
  await expect(rows.nth(1).getByRole("cell").first()).toHaveText("2099-01-01");
});

// Deleting one of two entries leaves the other untouched
test("deleting one entry does not remove others", async ({ page }) => {
  await page.goto("/");
  await fillAndSubmitForm(page, { amount: 100, source: "Alpha", category: "Personal" });
  await fillAndSubmitForm(page, { amount: 200, source: "Beta",  category: "food" });

  await expect(page.getByRole("cell", { name: "Alpha" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Beta" })).toBeVisible();

  // Delete the first visible row
  await page.getByRole("button", { name: /delete/i }).first().click();

  // One entry remains; exactly one source is still visible
  const remaining = await page.getByRole("cell", { name: /alpha|beta/i }).count();
  expect(remaining).toBe(1);
});
