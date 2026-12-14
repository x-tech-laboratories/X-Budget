// @vitest-environment jsdom
import "@x-tech-laboratories/x-app/web/react/test_stubs";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Client } from "@x-tech-laboratories/x-app/electron/bridge";
import { set_page_api } from "@x-tech-laboratories/x-app/app/web/page";
import { SettingsView } from "@x-tech-laboratories/x-app/app/web/settings_page";

import { app, type BudgetMethods } from "../src/app.ts";
import { pages } from "../src/web/pages.tsx";
import { money_settings } from "../src/web/settings/money.tsx";

afterEach(cleanup);

function fake_calls(saved: Record<string, unknown>): Client<BudgetMethods> {
  return {
    get_settings: vi.fn(async () => ({ ...saved })),
    list_budgets: vi.fn(async () => [{ id: "main", name: "Budget", position: 0, lines: 0, transactions: 0 }]),
    set_setting: vi.fn(async (key: string, value: unknown) => {
      saved[key] = value;
    }),
  } as unknown as Client<BudgetMethods>;
}

describe("settings", () => {
  it("shows how money is written and saves a new currency", async () => {
    const calls = fake_calls({ locale: "en-US", decimals: 0 });
    set_page_api({ host: "web", calls, device: null, backups: null, on_change: () => () => undefined });
    render(<SettingsView pages={{ app, pages, general_settings: money_settings }} />);

    expect(await screen.findByText("Amounts look like -$1,235.")).toBeTruthy();
    fireEvent.change(screen.getByRole("combobox", { name: "Currency" }), { target: { value: "JMD" } });

    await waitFor(() => expect(calls.set_setting).toHaveBeenCalledWith("currency", "JMD"));
  });

  it("saves a locale and decimal places", async () => {
    const calls = fake_calls({ locale: "en-US", decimals: 2 });
    set_page_api({ host: "web", calls, device: null, backups: null, on_change: () => () => undefined });
    render(<SettingsView pages={{ app, pages, general_settings: money_settings }} />);

    const locale = await screen.findByPlaceholderText("This device's");
    fireEvent.change(locale, { target: { value: "en-JM" } });
    fireEvent.blur(locale);

    await waitFor(() => expect(calls.set_setting).toHaveBeenCalledWith("locale", "en-JM"));
  });

  it("imports a budget file as a new budget named after it", async () => {
    const calls = fake_calls({ locale: "en-US", decimals: 0 }) as unknown as Record<string, ReturnType<typeof vi.fn>>;
    calls.import_budget = vi.fn(async () => ({ lines: 2, transactions: 1, skipped: 0 }));
    set_page_api({ host: "web", calls: calls as unknown as Client<BudgetMethods>, device: null, backups: null, on_change: () => () => undefined });
    render(<SettingsView pages={{ app, pages, general_settings: money_settings }} />);

    const picker = await screen.findByLabelText<HTMLInputElement>("Budget file");
    expect(picker.hidden).toBe(true);
    fireEvent.change(picker, { target: { files: [new File(['{"lines":[]}'], "Holiday.json")] } });

    await waitFor(() => expect(calls.import_budget).toHaveBeenCalledWith("Holiday", '{"lines":[]}'));
  });

  it("adds a CSV file's rows to the budget it was picked for", async () => {
    const calls = fake_calls({ locale: "en-US", decimals: 0 }) as unknown as Record<string, ReturnType<typeof vi.fn>>;
    calls.import_budget_transactions_csv = vi.fn(async () => ({ transactions: 2, skipped: 1 }));
    set_page_api({ host: "web", calls: calls as unknown as Client<BudgetMethods>, device: null, backups: null, on_change: () => () => undefined });
    render(<SettingsView pages={{ app, pages, general_settings: money_settings }} />);

    const picker = await screen.findByLabelText<HTMLInputElement>("Transactions for Budget");
    fireEvent.change(picker, { target: { files: [new File(["date\n2026-09-01"], "bank.csv")] } });

    await waitFor(() => expect(calls.import_budget_transactions_csv).toHaveBeenCalledWith("main", "date\n2026-09-01"));
  });

  it("saves a budget as JSON or its transactions as CSV", async () => {
    const calls = fake_calls({ locale: "en-US", decimals: 0 }) as unknown as Record<string, ReturnType<typeof vi.fn>>;
    calls.export_budget = vi.fn(async () => "{}");
    calls.export_budget_transactions_csv = vi.fn(async () => "date");
    const made = vi.fn(() => "blob:budget");
    Object.assign(URL, { createObjectURL: made, revokeObjectURL: vi.fn() });
    set_page_api({ host: "web", calls: calls as unknown as Client<BudgetMethods>, device: null, backups: null, on_change: () => () => undefined });
    render(<SettingsView pages={{ app, pages, general_settings: money_settings }} />);

    fireEvent.click(await screen.findByRole("button", { name: "Export JSON" }));
    fireEvent.click(screen.getByRole("button", { name: "Export CSV" }));
    await waitFor(() => expect(made).toHaveBeenCalledTimes(2));
    expect(calls.export_budget).toHaveBeenCalledWith("main");
    expect(calls.export_budget_transactions_csv).toHaveBeenCalledWith("main");
  });
});
