// The Transactions page: what actually came in and went out in one month, each charged to a line of the plan or left
// unbudgeted.

// ── Imports ──────────────────────────────────────────────────────────────────

import { useMemo } from "react";

import { this_month, today } from "@x-tech-laboratories/x-app/dates";
import { PeriodStepper } from "@x-tech-laboratories/x-app/web/react/controls";
import { entity_columns } from "@x-tech-laboratories/x-app/web/react/entity_views";
import { HistoryIcon } from "@x-tech-laboratories/x-app/web/react/icons";
import { Tile, Tiles, Toolbar } from "@x-tech-laboratories/x-app/web/react/layout";
import { RowActionButton } from "@x-tech-laboratories/x-app/web/react/row_actions";
import { SpecTable } from "@x-tech-laboratories/x-app/web/react/spec_form";
import { Loaded } from "@x-tech-laboratories/x-app/web/react/states";
import { attempt } from "@x-tech-laboratories/x-app/web/react/toasts";

import { transaction_entity } from "../../shared/budget/entities.ts";
import { line_title, type BudgetLine, type BudgetTransaction } from "../../shared/budget/model.ts";
import { calls, use_data } from "../api.ts";
import { BudgetPage, use_viewed_month, type BudgetContext, type Money } from "./common.tsx";
import { open_versions } from "./HistoryView.tsx";

// ── Columns ──────────────────────────────────────────────────────────────────

// The transaction's own fields, a line picked from the plan's tree, and the balance after the amounts.
function transaction_columns(lines: BudgetLine[], money: Money) {
  return entity_columns<BudgetTransaction>(transaction_entity, {
    fields: {
      // Sized to their contents, so the row's actions stay in view beside the steppers.
      date: { width: 150 },
      income: { step: money.step },
      expense: { step: money.step },
      // A line deleted since shows as unbudgeted, as the report counts it.
      line_id: { id: "line", tree: lines.map((line) => ({ ...line, name: line_title(line) })), placeholder: "Unbudgeted" },
    },
    after: { expense: [{ kind: "computed", id: "balance", label: "Balance", align: "right", width: 80, text: (row) => money.format(row.income - row.expense) }] },
  });
}

const name_of = (transaction: BudgetTransaction): string => transaction.description || "Transaction";

// ── Ledger ───────────────────────────────────────────────────────────────────

function Ledger({ budget, money, settings }: BudgetContext) {
  const [month, set_month] = use_viewed_month();
  const transactions = use_data((api) => api.list_budget_transactions(budget.id, month), [budget.id, month]);
  const plan = use_data((api) => api.get_budget_plan(budget.id), [budget.id]);
  const columns = useMemo(() => transaction_columns(plan.data?.lines ?? [], money), [plan.data, money]);

  // A new transaction lands in the month on screen: today in this month, else the month's first day.
  const add = () => attempt(calls().add_budget_transaction(budget.id, month === this_month() ? today() : `${month}-01`));

  return (
    <div className="stack">
      <Toolbar>
        <PeriodStepper label="Month" period="month" value={month} on_change={set_month} locale={money.locale || undefined} />
        <button type="button" className="accent solid" onClick={add}>Add transaction</button>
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
              {listed.length === 0 ? (
                <p className="muted">Nothing recorded this month.</p>
              ) : (
                <SpecTable<BudgetTransaction>
                  caption="Transactions"
                  columns={columns}
                  rows={listed}
                  row_key={(row) => row.id}
                  row_label={name_of}
                  on_change={(row, changes) => attempt(calls().update_budget_transaction(row.id, changes))}
                  row_actions={(row) => <RowActionButton icon={HistoryIcon} label={`History of ${name_of(row)}`} title="History" on_click={() => open_versions("transaction", row.id, name_of(row), money)} />}
                  on_remove={(row) => attempt(calls().remove_budget_transaction(row.id))}
                  hidden_columns={settings["budget.transaction_hidden_columns"] as string[]}
                  on_hidden_columns_change={(hidden) => attempt(calls().set_setting("budget.transaction_hidden_columns", hidden))}
                  fill_last_column={false}
                />
              )}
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
