import { describe, expect, it } from "vitest";

import { read_budget_json, read_transactions_csv, write_budget_json } from "../src/shared/budget/files.ts";

let next = 0;
const new_id = () => `n${++next}`;

describe("budget files", () => {
  it("reads loose JSON fields as empty, a lost parent or line as none, and skips lines without an id", () => {
    const text = JSON.stringify({
      format: "x-budget",
      lines: [{ id: "a", parent_id: "gone", title: 5, income: "12", expense: null }, { title: "No id" }, null],
      transactions: [{ date: "2026-08-01", line_id: "gone", income: "x" }, { date: "2026-02-30" }, null],
    });
    const read = read_budget_json(text, "b", new_id);
    expect(read.lines).toEqual([{ id: read.lines[0]!.id, budget_id: "b", parent_id: null, position: 0, title: "", income: 12, expense: 0, notes: "" }]);
    expect(read.transactions).toEqual([{ id: read.transactions[0]!.id, budget_id: "b", date: "2026-08-01", description: "", income: 0, expense: 0, line_id: null, notes: "" }]);
    expect(read.skipped).toBe(2);
    expect(() => read_budget_json("[]", "b", new_id)).toThrow("not an X-Budget budget");
  });

  it("writes a budget without its own id, and reads an empty or headerless CSV as nothing", () => {
    const written = JSON.parse(write_budget_json("Home", [], [{ id: "t", budget_id: "b", date: "2026-08-01", description: "", income: 0, expense: 1, line_id: null, notes: "" }]));
    expect(written.transactions[0]).not.toHaveProperty("budget_id");
    expect(read_transactions_csv("", "b", [], new_id)).toEqual({ transactions: [], skipped: 0 });
    expect(read_transactions_csv("date\n2026-08-01", "b", [], new_id).transactions[0]).toMatchObject({ description: "", income: 0, expense: 0, line_id: null, notes: "" });
  });
});
