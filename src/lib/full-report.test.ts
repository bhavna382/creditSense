import { expect, test } from "vitest";
import { fetchReport } from "@/server/bureau/client";
import { autopayAction, autopaySteps, doneKeys, isMarkedDone } from "./actions";
import { accountDetails, historyTable, sortAccounts } from "./full-report";

test("every reported month appears once, in its own year", async () => {
  for (const user of ["rahul", "ananya"] as const) {
    for (const account of (await fetchReport(user)).accounts) {
      const { rows, columns } = historyTable(account);
      expect(rows.flat().filter((cell) => typeof cell === "object")).toHaveLength(account.history.length);
      expect(rows.every((row) => row.length === columns.length)).toBe(true);
    }
  }
});

test("a late month lands in the right cell", async () => {
  const [loan] = (await fetchReport("ananya")).accounts;
  const { rows } = historyTable(loan);
  expect(rows[0][0]).toBe("2026");
  expect(rows[0][11]).toEqual({ status: "late", text: "30" });
});

test("details leave out what wasn't reported", async () => {
  const { accounts } = await fetchReport("ananya");
  const labels = accountDetails(accounts[0]).map(({ label }) => label);
  expect(labels).toContain("Loan amount");
  expect(labels).not.toContain("Card limit");
  expect(labels).not.toContain("Closed");
  expect(sortAccounts(accounts).at(-1)?.status).toBe("Closed");
});

test("autopay is done only when every account is, or was marked before we tracked them separately", async () => {
  const { accounts } = await fetchReport("ananya");
  const [one, both] = [autopayAction([accounts[0]]), autopayAction(accounts.slice(0, 2))];
  expect(isMarkedDone(one, doneKeys(one))).toBe(true);
  expect(isMarkedDone(both, doneKeys(one))).toBe(false);
  expect(isMarkedDone(both, doneKeys(both))).toBe(true);
  expect(isMarkedDone(both, ["autopay"])).toBe(true);
});

test("the autopay steps only mention what the user has", () => {
  const text = (hasLoan: boolean, hasCard: boolean) => JSON.stringify(autopaySteps(hasLoan, hasCard));
  expect(text(true, false)).not.toMatch(/card/i);
  expect(text(false, true)).not.toContain("EMI");
  for (const steps of [autopaySteps(true, false), autopaySteps(false, true)]) {
    expect(steps).toHaveLength(4);
    for (const { points } of steps) expect(points.length).toBeGreaterThan(0);
  }
});
