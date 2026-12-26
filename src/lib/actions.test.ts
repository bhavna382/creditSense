import { expect, test } from "vitest";
import { fetchReport } from "@/server/bureau/client";
import { getActions, type Flag } from "./actions";
import type { Account } from "./report";

const ids = (actions: { id: string }[]) => actions.map(({ id }) => id);
const load = async () => {
  const report = await fetchReport("ananya");
  const idOf = (lender: string) => report.accounts.find((account) => account.lender.includes(lender) && account.status === "Active")!.id;
  const act = (...flags: Flag[]) => getActions(report, flags);
  return { report, act, bajaj: idOf("BAJAJ"), sbi: idOf("SBI"), icici: idOf("ICICI") };
};

test("Ananya: overdue first, then card use", async () => {
  const { act } = await load();
  const actions = act();
  expect(ids(actions)).toEqual(["overdue", "utilisation", "autopay", "reminders"]);
  expect(actions[0]).toMatchObject({ value: "₹8,450", accounts: [{ note: "₹8,450" }] });
  expect(actions[0].steps[0]).toContain("Choose loan repayment.");
  expect(actions[1].value).toBe("₹1,14,000");
  expect(actions[1].accounts.map(({ note }) => note)).toEqual(["Pay ₹96,000", "Pay ₹18,000"]);
  expect(actions[2].accounts).toHaveLength(4);
});

test("Rahul has nothing urgent, and Kabir has nothing at all", async () => {
  expect(ids(getActions(await fetchReport("rahul")))).toEqual(["autopay", "reminders"]);
  expect(getActions(await fetchReport("kabir"))).toEqual([]);
});

test.each(["status", "balance", "unknown", "ownership"] as const)("never asks for an overdue amount flagged as %s", async (issue) => {
  const { act, bajaj } = await load();
  expect(ids(act({ accountId: bajaj, issue }))).toEqual(["dispute", "utilisation", "autopay", "reminders"]);
});

test("a flagged card leaves the payment plan", async () => {
  const { act, sbi, icici } = await load();
  expect(act({ accountId: sbi, issue: "balance" }).find(({ id }) => id === "utilisation")!.value).toBe("₹18,000");
  expect(ids(act({ accountId: sbi, issue: "balance" }, { accountId: icici, issue: "status" }))).not.toContain("utilisation");
});

test("autopay leaves out accounts that aren't the user's, but keeps ones with a wrong balance", async () => {
  const { act, bajaj } = await load();
  const names = (issue: Flag["issue"]) => act({ accountId: bajaj, issue }).find(({ id }) => id === "autopay")!.accounts.map(({ id }) => id);
  expect(names("unknown")).not.toContain(bajaj);
  expect(names("balance")).toContain(bajaj);
});

test("an account the user doesn't recognise is treated as urgent", async () => {
  const { act, bajaj } = await load();
  expect(act({ accountId: bajaj, issue: "unknown" })[0].title).toContain("don't recognise");
  expect(act({ accountId: bajaj, issue: "balance" })[0].title).toBe("Start a dispute");
  expect(ids(act({ accountId: "missing", issue: "balance" }))[0]).toBe("overdue");
});

test("card use appears only above 30%", async () => {
  const { report } = await load();
  const card = report.accounts.find(({ isCard }) => isCard)!;
  const withCard = (changes: Partial<Account>) => ids(getActions({ ...report, accounts: [{ ...card, overdue: 0, creditLimit: 100000, ...changes }] }));
  expect(withCard({ balance: 30000 })).not.toContain("utilisation");
  expect(withCard({ balance: 30001 })).toContain("utilisation");
  expect(withCard({ balance: 90000, status: "Closed" })).toEqual([]);
  expect(withCard({ balance: 90000, creditLimit: null })).not.toContain("utilisation");
});
