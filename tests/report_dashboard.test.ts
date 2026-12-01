// @vitest-environment jsdom
import { card_problem, clean_dashboards, run_card, type ChartCard } from "@x-tech-laboratories/x-app/dashboard";
import { expect, test } from "vitest";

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
