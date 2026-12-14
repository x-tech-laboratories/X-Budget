// The budget's records described as data, from which X-App makes their calls, their history and their views.

// ── Imports ──────────────────────────────────────────────────────────────────

import { define_entity } from "@x-tech-laboratories/x-app/entity";
import { read_setting } from "@x-tech-laboratories/x-app/settings";
import type { SqlDatabase } from "@x-tech-laboratories/x-app/sql";

// ── Transactions ─────────────────────────────────────────────────────────────

// Amounts are kept to the places shown, so what is stored is what is seen.
const places = (database: SqlDatabase): number => (read_setting(database, "decimals") ?? 2) as number;

// No foreign keys: a transaction keeps a deleted line's id and so reads as unbudgeted, and sync may bring a row before its parent.
export const transaction_entity = define_entity({
  name: "budget_transaction",
  plural: "budget_transactions",
  label: "Transaction",
  table: "budget_transactions",
  fields: {
    budget_id: { type: "link", to: "budgets", must_exist: true, writable: false, hint: "The budget it is in." },
    date: { type: "date", hint: "The day it moved; a date that is not a day is ignored." },
    description: { type: "text", title: true, hint: "What moved, such as August rent." },
    income: { type: "money", places, hint: "What came in." },
    expense: { type: "money", places, hint: "What went out." },
    line_id: { type: "link", to: "budget_lines", nullable: true, label: "Line", hint: "The line it is charged to, or null for unbudgeted." },
    notes: { type: "markdown", hint: "More about it, such as what was bought." },
  },
  add_with: ["budget_id", "date"],
  order: "date, rowid",
  history: true,
  aliases: { delete_budget_transaction: "remove" },
});
