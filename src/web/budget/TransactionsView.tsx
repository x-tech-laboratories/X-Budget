// The Transactions page: what actually came in and went out in one month, each charged to a line of the plan or left
// unbudgeted.

// ── Imports ──────────────────────────────────────────────────────────────────

import { useMemo } from "react";

import { this_month, today } from "@x-tech-laboratories/x-app/dates";
import { PeriodStepper } from "@x-tech-laboratories/x-app/web/react/controls";
import { entity_columns, entity_form_spec } from "@x-tech-laboratories/x-app/web/react/entity_views";
import { HistoryIcon } from "@x-tech-laboratories/x-app/web/react/icons";
import { Tile, Tiles, Toolbar } from "@x-tech-laboratories/x-app/web/react/layout";
import { RowActionButton } from "@x-tech-laboratories/x-app/web/react/row_actions";
import { SpecRecords } from "@x-tech-laboratories/x-app/web/react/spec_form";
import { Loaded } from "@x-tech-laboratories/x-app/web/react/states";
import { attempt } from "@x-tech-laboratories/x-app/web/react/toasts";

import { transaction_entity } from "../../shared/budget/entities.ts";
import { line_title, type BudgetLine, type BudgetTransaction } from "../../shared/budget/model.ts";
import { calls, use_data } from "../api.ts";
import { BudgetPage, use_viewed_month, type BudgetContext, type Money } from "./common.tsx";
import { open_versions } from "./HistoryView.tsx";

// ── Columns ──────────────────────────────────────────────────────────────────

// The transaction's own fields, a line picked from the plan's tree, and the balance after the amounts.
function transaction_views(lines: BudgetLine[], money: Money) {
  const options = {
    fields: {
      income: { step: money.step, format: money.format },
      expense: { step: money.step, format: money.format },
      // A line deleted since shows as unbudgeted, as the report counts it.
      line_id: { id: "line", tree: lines.map((line) => ({ ...line, name: line_title(line) })), placeholder: "Unbudgeted" },
    },
  };
  return {
    columns: entity_columns<BudgetTransaction>(transaction_entity, { ...options, after: { expense: [{ kind: "computed", id: "balance", label: "Balance", align: "right", text: (row) => money.format(row.income - row.expense) }] } }),
    form: entity_form_spec<BudgetTransaction>(transaction_entity, options),
  };
}

// A new transaction is added on its day, then given the rest of what the form set.
async function save(budget_id: string, row: BudgetTransaction, changes: Partial<BudgetTransaction>, adding: boolean): Promise<void> {
  if (!adding) return calls().update_budget_transaction(row.id, changes);
  const id = await calls().add_budget_transaction(budget_id, row.date);
  const { description, income, expense, line_id, notes } = row;
  await calls().update_budget_transaction(id, { description, income, expense, line_id, notes });
}

const name_of = (transaction: BudgetTransaction): string => transaction.description || "Transaction";

// ── Ledger ───────────────────────────────────────────────────────────────────

function Ledger({ budget, money, settings }: BudgetContext) {
  const [month, set_month] = use_viewed_month();
  const transactions = use_data((api) => api.list_budget_transactions(budget.id, month), [budget.id, month]);
  const plan = use_data((api) => api.get_budget_plan(budget.id), [budget.id]);
  const { columns, form } = useMemo(() => transaction_views(plan.data?.lines ?? [], money), [plan.data, money]);

  // A new transaction lands in the month on screen: today in this month, else the month's first day.
  const new_row = (): BudgetTransaction => ({ id: "", budget_id: budget.id, date: month === this_month() ? today() : `${month}-01`, description: "", income: 0, expense: 0, line_id: null, notes: "" });

  return (
    <div className="stack">
      <Toolbar>
        <PeriodStepper label="Month" period="month" value={month} on_change={set_month} locale={money.locale || undefined} />
      </Toolbar>
      <Loaded resource={transactions}>
        {(listed) => {
          const income = listed.reduce((total, transaction) => total + transaction.income, 0);
          const spent = listed.reduce((total, transaction) => total + transaction.expense, 0);
          return (
            <>
              <Tiles>
                <Tile label="Income" value={money.format(income)} />
                <Tile label="Spent" value={money.format(spent)} />
                <Tile label="Balance" value={money.format(income - spent)} tone={income - spent < 0 ? "bad" : "good"} />
              </Tiles>
              <SpecRecords<BudgetTransaction>
                caption="Transactions"
                columns={columns}
                rows={listed}
                row_key={(row) => row.id}
                row_label={name_of}
                form={form}
                new_row={new_row}
                add_label="Add transaction"
                on_save={(row, changes, adding) => attempt(save(budget.id, row, changes, adding))}
                row_actions={(row) => <RowActionButton icon={HistoryIcon} label={`History of ${name_of(row)}`} title="History" on_click={() => open_versions("transaction", row.id, name_of(row), money)} />}
                on_remove={(row) => attempt(calls().remove_budget_transaction(row.id))}
                hidden_columns={settings["budget.transaction_hidden_columns"] as string[]}
                on_hidden_columns_change={(hidden) => attempt(calls().set_setting("budget.transaction_hidden_columns", hidden))}
                fill_last_column={false}
              />
            </>
          );
        }}
      </Loaded>
    </div>
  );
}

export function TransactionsView() {
  return (
    <BudgetPage title="Transactions" subtitle="What actually came in and went out, month by month.">
      {(context) => <Ledger {...context} />}
    </BudgetPage>
  );
}
