// The settings and their defaults, the money every part shares and the budget's own, apart from the store so the page
// can read them without loading it; and how Settings shows the plain rows, each one's label, hint and control, drawn by
// X-App's SettingRows.

// ── Imports ──────────────────────────────────────────────────────────────────

import { shown, type SettingShow, type SettingSpec } from "@x-tech-laboratories/x-app/settings";

import type { RollupMode } from "./budget/model.ts";

// ── Defaults ─────────────────────────────────────────────────────────────────

export const money_setting_defaults = {
  // An ISO 4217 code such as "USD" or "JMD".
  currency: "USD",
  // A locale such as "en-US"; empty uses the reader's own.
  locale: "",
  // Places amounts are kept and shown with; 0 budgets in whole units.
  decimals: 2,
};

export const budget_setting_defaults = {
  "budget.rollup_mode": "computed" satisfies RollupMode,
  // How many months the report's trend shows, ending with the month viewed.
  "budget.trend_months": 6,
  "budget.plan_column_order": [] as string[],
  "budget.plan_hidden_columns": [] as string[],
  "budget.transaction_hidden_columns": [] as string[],
};

// ── Shown ────────────────────────────────────────────────────────────────────

const rows: Record<string, { show: SettingShow }> = {
  // Its choices are named in the locale set, so the page works them out as it draws.
  currency: shown("Currency", { kind: "select", choices: [] }),
  decimals: shown("Decimal places", { kind: "number", min: 0, max: 6 }, "Amounts are kept and shown with this many; typing more rounds to it. 0 budgets in whole units."),
  "budget.trend_months": shown("Months shown", { kind: "number", min: 1, max: 36 }, "How many months the trend covers, ending with the month viewed."),
  history_days: shown("Days kept", { kind: "number", min: 0, max: 3650 }, "Changes older than this go, each line and transaction keeping its newest version. 0 keeps everything."),
  locale: shown("Locale", { kind: "text", placeholder: "This device's" }, "Such as en-US or en-JM, for how numbers and months are written. Empty uses this device's."),
  "budget.rollup_mode": shown(
    "Parent lines",
    {
      kind: "select",
      choices: [
        { value: "computed", label: "Computed: a parent is the sum of its lines" },
        { value: "additive", label: "Own and lines: a parent's own amounts are added to its lines'" },
        { value: "cap", label: "Cap: a parent is an allocation its lines draw on" },
      ],
    },
    "Applies to income and expense apart, and to the plan and the report alike. Switching reads the same budget a new way; nothing typed changes.",
  ),
};

// X-App keeps a year of history unless the app says otherwise.
const defaults: Record<string, unknown> = { ...money_setting_defaults, ...budget_setting_defaults, history_days: 365 };

// Each row's spec with its default, which an emptied number goes back to.
export const settings_shown: Record<string, SettingSpec> = Object.fromEntries(Object.entries(rows).map(([key, row]) => [key, { default: defaults[key], ...row }]));
