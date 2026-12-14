// A budget as a file: the whole budget as JSON, its lines and transactions as they are kept, and its transactions as CSV
// for spreadsheets and bank statements.

// ── Imports ──────────────────────────────────────────────────────────────────

import { csv_records, write_csv_records } from "@x-tech-laboratories/x-app/csv";
import { is_day } from "@x-tech-laboratories/x-app/dates";

import { line_paths, line_tree, type BudgetLine, type BudgetTransaction } from "./model.ts";

// ── Shapes ───────────────────────────────────────────────────────────────────

export const budget_file_format = "x-budget";
export const budget_file_version = 1;

export interface ReadBudget {
  lines: BudgetLine[];
  transactions: BudgetTransaction[];
  // Transactions left out because their date is not a day, which no month could show.
  skipped: number;
}

type Loose = Record<string, unknown> | null | undefined;

function text_of(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function number_of(value: unknown): number {
  const number = Number(value);
  return value !== undefined && value !== null && value !== "" && Number.isFinite(number) ? number : 0;
}

// ── JSON ─────────────────────────────────────────────────────────────────────

// The budget's lines and transactions as they are kept, without the budget's own id.
export function write_budget_json(name: string, lines: BudgetLine[], transactions: BudgetTransaction[]): string {
  return JSON.stringify(
    {
      format: budget_file_format,
      version: budget_file_version,
      name,
      lines: lines.map(({ budget_id: _budget, ...line }) => line),
      transactions: transactions.map(({ budget_id: _budget, ...transaction }) => transaction),
    },
    null,
    2,
  );
}

// Every id is new, so one file can be read into several budgets; links to lines follow their new ids.
export function read_budget_json(text: string, budget_id: string, new_id: () => string): ReadBudget {
  let parsed: Loose;
  try {
    parsed = JSON.parse(text.trim()) as Loose;
  } catch {
    throw new Error("The file is not valid JSON.");
  }
  if (parsed?.format !== budget_file_format || !Array.isArray(parsed.lines) || !Array.isArray(parsed.transactions)) throw new Error("The file is not an X-Budget budget.");
  if (number_of(parsed.version) > budget_file_version) throw new Error("The file is from a newer X-Budget; update to import it.");

  const listed_lines = (parsed.lines as Loose[]).filter((line) => typeof line?.id === "string");
  const line_ids = new Map(listed_lines.map((line) => [line!.id as string, new_id()]));
  const lines = listed_lines.map((line): BudgetLine => ({
    id: line_ids.get(line!.id as string)!,
    budget_id,
    parent_id: line_ids.get(text_of(line?.parent_id)) ?? null,
    position: number_of(line?.position),
    title: text_of(line?.title),
    income: number_of(line?.income),
    expense: number_of(line?.expense),
    notes: text_of(line?.notes),
  }));
  const listed = parsed.transactions as Loose[];
  const transactions = listed
    .filter((entry) => is_day(entry?.date))
    .map((entry): BudgetTransaction => ({
      id: new_id(),
      budget_id,
      date: entry!.date as string,
      description: text_of(entry?.description),
      income: number_of(entry?.income),
      expense: number_of(entry?.expense),
      line_id: line_ids.get(text_of(entry?.line_id)) ?? null,
      notes: text_of(entry?.notes),
    }));
  return { lines, transactions, skipped: listed.length - transactions.length };
}

// ── CSV ──────────────────────────────────────────────────────────────────────

const transaction_csv_columns = ["date", "description", "income", "expense", "line", "notes"];

// One row per transaction, its line named by its whole path, such as "Housing / Rent".
export function write_transactions_csv(lines: BudgetLine[], transactions: BudgetTransaction[]): string {
  const paths = line_paths(line_tree(lines));
  return write_csv_records(
    transaction_csv_columns,
    transactions.map((transaction) => ({ ...transaction, line: transaction.line_id ? paths.get(transaction.line_id) ?? "" : "" })),
  );
}

// Rows with a date and the columns above, any in any order; a line path that names no line leaves the row unbudgeted.
export function read_transactions_csv(text: string, budget_id: string, lines: BudgetLine[], new_id: () => string): { transactions: BudgetTransaction[]; skipped: number } {
  const records = csv_records(text);
  if (records.length > 0 && !("date" in records[0]!)) throw new Error('Expected a CSV file with a "date" column.');
  const by_path = new Map([...line_paths(line_tree(lines))].map(([id, path]) => [path.toLocaleLowerCase(), id]));
  const transactions = records
    .filter((record) => is_day(record.date?.trim()))
    .map((record): BudgetTransaction => ({
      id: new_id(),
      budget_id,
      date: record.date!.trim(),
      description: record.description ?? "",
      income: number_of(record.income),
      expense: number_of(record.expense),
      line_id: by_path.get((record.line ?? "").trim().toLocaleLowerCase()) ?? null,
      notes: record.notes ?? "",
    }));
  return { transactions, skipped: records.length - transactions.length };
}
