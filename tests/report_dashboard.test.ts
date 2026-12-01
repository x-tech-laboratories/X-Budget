// @vitest-environment jsdom
import { card_problem, clean_dashboards, run_card, type ChartCard } from "@x-tech-laboratories/x-app/dashboard";
import { expect, test, vi } from "vitest";

const api = vi.hoisted(() => ({
  get_settings: async () => ({ currency: "EUR", decimals: 2, locale: "en" }),
  list_budgets: async () => [{ id: "main", name: "Main" }, { id: "house", name: "House" }],
  get_budget_report: vi.fn(async (budget_id: string) => ({ trend: budget_id === "main" ? [{ month: "2026-11", income: 3000, spent: 2500, balance: 500, on_budget: 2000, off_budget: 500 }] : [] })),
}));
vi.mock("../src/web/api.ts", () => ({ calls: () => api }));

import { month_row, month_start, months_set, report_dashboard, report_page_dashboard, spending_rows, spending_set } from "../src/web/budget/report_dashboard.ts";

const november = { month: "2026-11", income: 3000, spent: 2500, balance: 500, on_budget: 2000, off_budget: 500 };

test("a month starts on its first day, on this device's clock", () => {
  expect(new Date(month_start("2026-11") * 1000)).toEqual(new Date(2026, 10, 1));
});

test("a month of the trend is one row of its figures, and two of its spending, on and off budget", () => {
  expect(month_row(november)).toEqual({ month: month_start("2026-11"), income: 3000, spent: 2500, balance: 500, on_budget: 2000, off_budget: 500 });
  expect(spending_rows(november)).toEqual([
    { month: month_start("2026-11"), part: "On budget", amount: 2000 },
    { month: month_start("2026-11"), part: "Off budget", amount: 500 },
  ]);
});

test("the Report's dashboard starts with the spending on and off budget per month, below the month's report", () => {
  const dashboard = report_dashboard();
  const chart = dashboard.cards[0] as ChartCard;
  expect(report_page_dashboard.place).toBe("below");
  expect(report_page_dashboard.data_sources.map((source) => source.id)).toEqual([months_set.id, spending_set.id]);
  expect(card_problem(chart, spending_set)).toBeNull();
  expect(clean_dashboards(JSON.parse(JSON.stringify([dashboard])))).toEqual([dashboard]);
  const result = run_card(spending_set, spending_rows(november), chart, Date.now());
  expect(result.total).toBe(2500);
});

test("the data sets load the trend of the budget this device views, its amounts in the settings' currency", async () => {
  const [months, spending] = report_page_dashboard.data_sources;
  expect(await months!.load({ since: null })).toEqual([month_row(november)]);
  expect(await spending!.load({ since: null })).toEqual(spending_rows(november));
  expect(api.get_budget_report).toHaveBeenCalledWith("main", expect.any(String));
  expect(months_set.fields.find((field) => field.id === "income")!.format!(12.5)).toContain("12.50");
});
