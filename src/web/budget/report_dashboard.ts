// The Report page's dashboards: each month of the chosen budget's trend as rows a chart card measures, with the
// spending on and off budget month by month as the dashboard they start with.

// ── Imports ──────────────────────────────────────────────────────────────────

import { new_chart_card, type ChartCard, type Dashboard, type DataRow, type DataSet } from "@x-tech-laboratories/x-app/dashboard";
import { this_month } from "@x-tech-laboratories/x-app/dates";
import { browser_storage, read_pref } from "@x-tech-laboratories/x-app/web/prefs";
import type { PageDashboard } from "@x-tech-laboratories/x-app/app/web/page_dashboards";

import type { TrendMonth } from "../../shared/budget/model.ts";
import { calls } from "../api.ts";
import { budget_pref, chosen_budget, money_of, type Money } from "./common.tsx";

// ── Money ────────────────────────────────────────────────────────────────────

// The money the last load read from the settings, so amounts show in the budget's currency.
let money: Money = money_of({});

const amount = (value: number): string => money.format(value);

// ── Data sets ────────────────────────────────────────────────────────────────

const on_colour = "var(--status-success)";
const off_colour = "var(--status-danger)";

const month_field = { id: "month", label: "Month", kind: "time", clock: "seconds" } as const;

export const months_set: DataSet = {
  id: "months",
  label: "Months",
  time_field: "month",
  fields: [
    month_field,
    { id: "income", label: "Income", kind: "number", format: amount },
    { id: "spent", label: "Spent", kind: "number", format: amount },
    { id: "balance", label: "Balance", kind: "number", format: amount },
    { id: "on_budget", label: "Spent on budget", kind: "number", format: amount },
    { id: "off_budget", label: "Spent off budget", kind: "number", format: amount },
  ],
};

export const spending_set: DataSet = {
  id: "spending",
  label: "Spending",
  time_field: "month",
  fields: [
    month_field,
    { id: "part", label: "Part", kind: "text", order: ["On budget", "Off budget"], colors: { "On budget": on_colour, "Off budget": off_colour } },
    { id: "amount", label: "Amount", kind: "number", format: amount },
  ],
};

// The first moment of a month such as 2026-11, in seconds, on this device's clock.
export function month_start(month: string): number {
  const [year, number] = month.split("-").map(Number);
  return new Date(year!, number! - 1, 1).getTime() / 1000;
}

export function month_row(entry: TrendMonth): DataRow {
  return { month: month_start(entry.month), income: entry.income, spent: entry.spent, balance: entry.balance, on_budget: entry.on_budget, off_budget: entry.off_budget };
}

// Each month's spending as two rows, on budget and off, which add up to what was spent.
export function spending_rows(entry: TrendMonth): DataRow[] {
  const month = month_start(entry.month);
  return [{ month, part: "On budget", amount: entry.on_budget }, { month, part: "Off budget", amount: entry.off_budget }];
}

// ── Loading ──────────────────────────────────────────────────────────────────

// The trend of the budget this device views, up to this month, as the settings' trend length gives it.
async function load_trend(): Promise<TrendMonth[]> {
  const api = calls();
  const [settings, budgets] = await Promise.all([api.get_settings(), api.list_budgets()]);
  money = money_of(settings);
  const budget = chosen_budget(budgets, read_pref(browser_storage(), budget_pref, "main"));
  return budget ? (await api.get_budget_report(budget.id, this_month())).trend : [];
}

// ── Dashboard ────────────────────────────────────────────────────────────────

function spending_chart(): ChartCard {
  return { ...new_chart_card("spending", spending_set), title: "Spending on and off budget", group_by: "month", bucket: "month", split_by: "part", measure: "sum", measure_field: "amount", view: "stacked_bars" };
}

export function report_dashboard(): Dashboard {
  return { id: "report", name: "Trend", cards: [spending_chart()], places: [{ id: "spending", x: 0, y: 0, w: 12, h: 7 }] };
}

export const report_page_dashboard: PageDashboard = {
  data_sources: [
    { ...months_set, load: async () => (await load_trend()).map(month_row) },
    { ...spending_set, load: async () => (await load_trend()).flatMap(spending_rows) },
  ],
  initial: report_dashboard,
  place: "below",
};
