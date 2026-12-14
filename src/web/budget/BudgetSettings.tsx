// The budget's settings: how parent lines add up, the budgets themselves with their files, and how far back the trend
// reaches.

// ── Imports ──────────────────────────────────────────────────────────────────

import { useState } from "react";
import { CommitInput, FileButton } from "@x-tech-laboratories/x-app/web/react/controls";
import { confirm_dialog } from "@x-tech-laboratories/x-app/web/react/dialog";
import { SettingRow, type SettingsSection } from "@x-tech-laboratories/x-app/web/react/layout";
import { SettingRows } from "@x-tech-laboratories/x-app/web/react/setting_rows";
import { Loaded } from "@x-tech-laboratories/x-app/web/react/states";
import { toast } from "@x-tech-laboratories/x-app/web/react/toasts";
import { attempt } from "@x-tech-laboratories/x-app/web/react/toasts";

import type { BudgetSummary } from "../../shared/budget/store.ts";
import { settings_shown } from "../../shared/settings.ts";
import { calls, use_data } from "../api.ts";
import type { PageSettingsProps } from "@x-tech-laboratories/x-app/app/web/app_page";

// ── Budgets ──────────────────────────────────────────────────────────────────

function download(name: string, text: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

function delete_budget(budget: BudgetSummary): void {
  confirm_dialog({
    title: `Delete ${budget.name}?`,
    message: `Its ${budget.lines} line(s) and ${budget.transactions} transaction(s) go with it. Export it first to keep a copy.`,
    confirm_label: "Delete budget",
    danger: true,
    type_to_confirm: budget.name,
    run: async () => void (await calls().delete_budget(budget.id)),
  });
}

// The rows of a CSV file come in as transactions of this budget.
async function import_csv(budget: BudgetSummary, text: string): Promise<void> {
  try {
    const result = await calls().import_budget_transactions_csv(budget.id, text);
    const skipped = result.skipped > 0 ? ` ${result.skipped} without a date were left out.` : "";
    toast(`Imported ${result.transactions} transaction(s) into ${budget.name}.${skipped}`, { tone: "good" });
  } catch (error) {
    toast(`Could not import: ${error instanceof Error ? error.message : String(error)}`, { tone: "bad" });
  }
}

function BudgetRow({ budget }: { budget: BudgetSummary }) {
  return (
    <SettingRow label={<CommitInput type="text" aria-label="Budget name" value={budget.name} on_commit={(event) => event.currentTarget.value !== budget.name && attempt(calls().rename_budget(budget.id, event.currentTarget.value))} />} hint={`${budget.lines} line(s), ${budget.transactions} transaction(s)`}>
      <button type="button" onClick={() => attempt(calls().export_budget(budget.id).then((text) => download(`${budget.name}.json`, text, "application/json")))}>Export JSON</button>
      <button type="button" onClick={() => attempt(calls().export_budget_transactions_csv(budget.id).then((text) => download(`${budget.name} transactions.csv`, text, "text/csv")))}>Export CSV</button>
      <FileButton label="Import CSV…" picker_label={`Transactions for ${budget.name}`} accept="text/csv,.csv" on_text={(text) => void import_csv(budget, text)} />
      <button type="button" className="remove" onClick={() => delete_budget(budget)}>Delete</button>
    </SettingRow>
  );
}

// A file always becomes a new budget named after it, so importing never replaces one already here.
function Budgets() {
  const budgets = use_data((api) => api.list_budgets());
  const [busy, set_busy] = useState(false);

  async function import_file(text: string, name: string): Promise<void> {
    set_busy(true);
    try {
      const result = await calls().import_budget(name.replace(/\.json$/i, ""), text);
      const skipped = result.skipped > 0 ? ` ${result.skipped} without a date were left out.` : "";
      toast(`Imported ${result.lines} line(s) and ${result.transactions} transaction(s).${skipped}`, { tone: "good" });
    } catch (error) {
      toast(`Could not import: ${error instanceof Error ? error.message : String(error)}`, { tone: "bad" });
    } finally {
      set_busy(false);
    }
  }

  return (
    <Loaded resource={budgets}>
      {(listed) => (
        <>
          {listed.map((budget) => <BudgetRow key={budget.id} budget={budget} />)}
          <SettingRow label="Add" hint="A JSON file exported here becomes a new budget. A budget's CSV holds its transactions; importing one adds them to that budget.">
            <button type="button" onClick={() => attempt(calls().add_budget("New budget"))}>New budget</button>
            <FileButton label={busy ? "Importing…" : "Import JSON…"} picker_label="Budget file" accept="application/json,.json" disabled={busy} on_text={(text, name) => void import_file(text, name)} />
          </SettingRow>
        </>
      )}
    </Loaded>
  );
}

// ── Sections ─────────────────────────────────────────────────────────────────

export function plan_settings(props: PageSettingsProps): SettingsSection[] {
  return [
    { id: "parent-lines", heading: "Parent lines", hint: "How a line with lines under it adds up.", content: <SettingRows specs={settings_shown} keys={["budget.rollup_mode"]} settings={props.settings} set_setting={props.set_setting} /> },
    { id: "budgets", heading: "Budgets", hint: "Each budget keeps its own plan and transactions.", content: <Budgets /> },
  ];
}

export function report_settings({ settings, set_setting }: PageSettingsProps): SettingsSection[] {
  return [
    {
      id: "trend",
      heading: "Trend",
      content: (
<SettingRows specs={settings_shown} keys={["budget.trend_months"]} settings={settings} set_setting={set_setting} />
      ),
    },
  ];
}

export function history_settings({ settings, set_setting }: PageSettingsProps): SettingsSection[] {
  return [
    {
      id: "history",
      heading: "History",
      content: (
<SettingRows specs={settings_shown} keys={["history_days"]} settings={settings} set_setting={set_setting} />
      ),
    },
  ];
}
