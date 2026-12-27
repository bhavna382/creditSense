import { expect, test } from "vitest";
import { fetchReport } from "@/server/bureau/client";
import { getActions, nameOf } from "./actions";
import type { DisputeDetails } from "./disputes";
import type { Account } from "./report";

const TODAY = "2026-12-26";
const ids = (actions: { id: string }[]) => actions.map(({ id }) => id);
const load = async () => {
  const report = await fetchReport("ananya");
  const find = (lender: string) => nameOf(report.accounts.find((account) => account.lender.includes(lender) && account.status === "Active")!);
  const act = (...disputes: DisputeDetails[]) => getActions(report, disputes, TODAY);
  return { report, act, bajaj: find("BAJAJ"), sbi: find("SBI"), icici: find("ICICI") };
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
  expect(ids(getActions(await fetchReport("rahul"), [], TODAY))).toEqual(["autopay", "reminders"]);
  expect(getActions(await fetchReport("kabir"), [], TODAY)).toEqual([]);
});

const raisedOn = "2026-12-20";

test("never asks for an overdue amount, autopay or a reminder on a disputed account", async () => {
  const { act, bajaj } = await load();
  const actions = act({ account: bajaj, raisedOn });
  expect(ids(actions)).toEqual(["utilisation", "autopay", "reminders"]);
  expect(actions.flatMap(({ accounts }) => accounts.map(({ name }) => name))).not.toContain(bajaj);
  expect(ids(act({ account: "Personal or contact details", raisedOn }))[0]).toBe("overdue");
});

test("a disputed card leaves the payment plan", async () => {
  const { act, sbi, icici } = await load();
  expect(act({ account: sbi, raisedOn }).find(({ id }) => id === "utilisation")!.value).toBe("₹18,000");
  expect(ids(act({ account: sbi, raisedOn }, { account: icici, raisedOn }))).not.toContain("utilisation");
});

test("a dispute becomes the next step only once it is late, until there is a result", async () => {
  const { act, bajaj } = await load();
  const late = { account: bajaj, raisedOn: "2026-11-01" };
  expect(act(late)[0]).toMatchObject({ id: "dispute", value: "1 dispute" });
  expect(ids(act({ ...late, result: "not changed" }))).not.toContain("dispute");
});

test("card use appears only above 30%", async () => {
  const { report } = await load();
  const card = report.accounts.find(({ isCard }) => isCard)!;
  const withCard = (changes: Partial<Account>) => ids(getActions({ ...report, accounts: [{ ...card, overdue: 0, creditLimit: 100000, ...changes }] }, [], TODAY));
  expect(withCard({ balance: 30000 })).not.toContain("utilisation");
  expect(withCard({ balance: 30001 })).toContain("utilisation");
  expect(withCard({ balance: 90000, status: "Closed" })).toEqual([]);
  expect(withCard({ balance: 90000, creditLimit: null })).not.toContain("utilisation");
});
