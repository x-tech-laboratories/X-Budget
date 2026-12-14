// The budget calls described for other programs: what each does and the arguments it takes.

// ── Imports ──────────────────────────────────────────────────────────────────

import type { JsonSchema, MethodSpec } from "@x-tech-laboratories/x-app/api_spec";

import { amount, budget_id, id_of, json_file, month, text } from "../api_schemas.ts";

// ── Shapes ───────────────────────────────────────────────────────────────────

const line_changes: JsonSchema = {
  type: "object",
  description: "Only the fields given change.",
  properties: {
    title: text("The line's name, such as Rent."),
    income: { ...amount, description: "What the line expects to come in each month." },
    expense: { ...amount, description: "What the line expects to go out each month." },
    notes: text("A note on the line."),
  },
};

const version_id: JsonSchema = { type: "string", description: "The version's id, as a list_*_versions or list_budget_changes call gives it." };

// ── Calls ────────────────────────────────────────────────────────────────────

export const budget_api = {
  list_budgets: { description: "Lists the budgets, each with how many lines and transactions it holds.", params: [] },
  add_budget: { description: "Adds an empty budget. Gives back its id.", params: [{ name: "name", schema: text("The budget's name, such as Household.") }] },
  rename_budget: { description: "Renames a budget.", params: [{ name: "id", schema: budget_id }, { name: "name", schema: text("The new name.") }] },
  delete_budget: {
    description: "Deletes a budget with all its lines and transactions. Gives back how many of each went.",
    params: [{ name: "id", schema: budget_id }],
  },

  get_budget_plan: {
    description:
      "Gives a budget's lines, each with its totals under the parent rule set in Settings (computed, additive or cap), and the plan's total income, expense and balance. Lines nest by parent_id and sort by position.",
    params: [{ name: "budget_id", schema: budget_id }],
  },
  add_budget_line: {
    description: "Adds an empty line last among its siblings. Gives back its id.",
    params: [{ name: "budget_id", schema: budget_id }, { name: "parent_id", schema: { type: ["string", "null"], description: "The line to add it under, or null for the top." } }],
  },
  update_budget_line: { description: "Changes a line's title, planned amounts or notes.", params: [{ name: "id", schema: id_of("line") }, { name: "changes", schema: line_changes }] },
  move_budget_line: {
    description: "Moves a line, with everything under it, to a parent and a place among that parent's lines; never inside itself.",
    params: [
      { name: "id", schema: id_of("line") },
      { name: "parent_id", schema: { type: ["string", "null"], description: "The new parent line, or null for the top." } },
      { name: "position", schema: { type: "number", description: "Where among its siblings, which sort by this number; any number between two siblings' places it between them." } },
    ],
  },
  delete_budget_line: {
    description: "Deletes a line and every line under it. Transactions charged to them stay, as unbudgeted. Gives back how many lines went.",
    params: [{ name: "id", schema: id_of("line") }],
  },

  list_budget_transactions: {
    description: "Lists one month's transactions of a budget, by day.",
    params: [{ name: "budget_id", schema: budget_id }, { name: "month", schema: month }],
  },

  get_budget_report: {
    description:
      "Measures a month against the plan: income, spending and balance; on budget, every amount within the limits of its line, and off budget, every amount past them or unbudgeted, kept per column; what went off budget; each line's plan beside what moved; the month's income; and the months before it as a trend.",
    params: [{ name: "budget_id", schema: budget_id }, { name: "month", schema: month }],
  },

  export_budget: {
    description: 'Gives a whole budget as X-Budget\'s JSON: {format: "x-budget", version, name, lines, transactions}, lines nesting by parent_id and transactions naming their line_id.',
    params: [{ name: "budget_id", schema: budget_id }],
  },
  import_budget: {
    description: "Reads a file export_budget gave into a new budget. Gives back its id and how many lines and transactions came in.",
    params: [{ name: "name", schema: text("The new budget's name.") }, { name: "text", schema: json_file }],
  },
  export_budget_transactions_csv: {
    description: "Gives every transaction of a budget as CSV with the columns date, description, income, expense, line (the line's path, such as Housing / Rent) and notes.",
    params: [{ name: "budget_id", schema: budget_id }],
  },
  import_budget_transactions_csv: {
    description: "Adds the rows of a CSV file to a budget as transactions, by the columns export_budget_transactions_csv gives; only date is needed, a line path naming no line leaves the row unbudgeted, and rows without a day are left out. Gives back how many came in and how many were left out.",
    params: [{ name: "budget_id", schema: budget_id }, { name: "text", schema: text("The CSV file's text.") }],
  },

  list_line_versions: { description: "Lists every version of one line, newest first, deleted ones included.", params: [{ name: "line_id", schema: id_of("line") }] },
  list_transaction_versions: {
    description: "Lists every version of one transaction, newest first, deleted ones included.",
    params: [{ name: "transaction_id", schema: id_of("transaction") }],
  },
  list_budget_changes: {
    description: "Lists the latest changes to a budget's lines and transactions on every device, newest first.",
    params: [{ name: "budget_id", schema: budget_id }, { name: "limit", schema: { type: "integer", minimum: 1, description: "How many changes to give." } }],
  },
  restore_line_version: {
    description: "Makes a version of a line the current one; a deleted line comes back with the lines deleted along with it.",
    params: [{ name: "version_id", schema: version_id }],
  },
  restore_transaction_version: { description: "Makes a version of a transaction the current one, bringing it back if it was deleted.", params: [{ name: "version_id", schema: version_id }] },
} satisfies Record<string, MethodSpec>;
