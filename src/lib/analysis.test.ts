import { expect, test } from "vitest";
import { fetchReport } from "@/server/bureau/client";
import { analyse, bandOf, monthsBetween, toMark } from "./analysis";
import type { Account, CreditReport } from "./report";

const account = (changes: Partial<Account> = {}): Account => ({
  id: "T001", lender: "HDFC BANK LTD", numberEnding: "0001", type: "Credit Card", isCard: true, ownership: "Individual", status: "Active",
  opened: "2020-01-01", lastPayment: null, closed: null, reported: "2026-11-30", highCredit: 0, creditLimit: 100000, balance: 10000, overdue: 0,
  writtenOff: null, settled: null, emi: null, interestRate: null, tenureMonths: null, history: [{ month: "2026-11", code: "000" }], ...changes,
});
const report = (changes: Partial<CreditReport> = {}): CreditReport => ({
  name: "TEST", controlNumber: "1", date: "2026-12-25", score: 700, accounts: [account()], enquiries: [], ...changes,
});
const find = (input: CreditReport, factor: string) => analyse(input).findings.find((finding) => finding.factor === factor)!;
const levels = (input: CreditReport) => Object.fromEntries(analyse(input).findings.flatMap(({ factor, level }) => (level ? [[factor, level]] : [])));

test("Rahul: healthy, with one old late payment", async () => {
  const rahul = await fetchReport("rahul");
  expect(levels(rahul)).toEqual({ "Payment history": "Watch", "Credit utilisation": "Good", "Age of credit": "Good", "Credit enquiries": "Good" });
  expect(find(rahul, "Payment history").lines.join(" ")).toMatch(/one late payment, in Feb 2024.*didn't report 12 months.*1 month is marked STD/);
  expect(find(rahul, "Credit utilisation").lines[0]).toContain("18.4%");
  expect(find(rahul, "Age of credit").lines.join(" ")).toMatch(/Axis Bank auto loan, now closed.*ICICI Bank credit card open/);
  expect(find(rahul, "Age of credit").stats[0].value).toBe("8 years and 5 months");
  expect(find(rahul, "Total debt").table!.total).toEqual(["Total", "₹35,86,450", "₹39,120", ""]);
});

test("Ananya: payments and card use need fixing, and come first", async () => {
  const ananya = await fetchReport("ananya");
  const { findings, summary } = analyse(ananya);
  expect(findings.map(({ level }) => level)).toEqual(["Fix", "Fix", "Watch", "Good", undefined]);
  expect(summary).toBe("Two things need fixing first: payment history and credit utilisation.");
  expect(findings[0].lines.join(" ")).toMatch(/₹8,450 is overdue now on your Bajaj Finance personal loan.*3 late payments.*Nov 2026, Aug 2026 and Jun 2026/);
  expect(findings[1].lines.join(" ")).toMatch(/₹2,19,000 of your ₹3,50,000.*62.6%.*78%.*₹1,05,000 for you. Paying ₹1,14,000/);
  expect(findings[2].stats[0].value).toBe("4");
  expect(findings[2].table!.rows).toHaveLength(5);
  expect(findings[4].lines[0]).toContain("₹2,19,000 on cards and ₹2,02,700 on loans");
  expect(findings[4].table!.total).toEqual(["Total", "₹4,21,700", "₹12,700", ""]);
});

test("advice is always one of the lines, so the AI reads it too", async () => {
  for (const user of ["rahul", "ananya"] as const) {
    const advised = analyse(await fetchReport(user)).findings.filter(({ advice }) => advice);
    expect(advised.length).toBeGreaterThan(1);
    for (const { advice, lines } of advised) expect(lines).toContain(advice);
  }
});

test("the tables show the same numbers as the text", async () => {
  const ananya = await fetchReport("ananya");
  const payments = find(ananya, "Payment history").table!;
  expect(payments.columns.map(({ label }) => label).slice(1, 13).join(" ")).toBe("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec");
  expect(payments.rows[0]).toMatchObject({ 0: "Bajaj Finance personal loan", 6: { status: "late", text: "30" }, 7: { status: "on time" }, 11: { status: "late" }, 12: { status: "not reported" }, 13: "₹8,450" });
  expect(payments.rows).toHaveLength(4);
  expect(payments.rows.flat().filter((cell) => typeof cell === "object" && "status" in cell && cell.status === "late")).toHaveLength(3);
  const cards = find(ananya, "Credit utilisation").table!;
  expect(cards.rows.map((row) => row[4])).toEqual(["Pay ₹96,000", "Pay ₹18,000"]);
  expect(cards.total![4]).toBe("Pay ₹1,14,000");
});

test.each([[300, "Poor"], [549, "Poor"], [550, "Fair"], [649, "Fair"], [650, "Good"], [749, "Good"], [750, "Excellent"], [900, "Excellent"]])("a score of %i is %s", (score, name) => {
  expect(bandOf(score).name).toBe(name);
});

test("Ananya's later report shows the improvement", async () => {
  expect(levels(await fetchReport("ananya", "2026-12-25"))["Credit utilisation"]).toBe("Good");
});

test.each([[30000, "Good"], [30001, "Watch"], [50000, "Watch"], [50001, "Fix"], [0, "Good"]])("a balance of %i on a 1 lakh limit is %s", (balance, level) => {
  expect(find(report({ accounts: [account({ balance })] }), "Credit utilisation").level).toBe(level);
});

test("one very full card is worth watching even if the total is fine", () => {
  const accounts = [account({ balance: 51000 }), account({ creditLimit: 900000, balance: 0 })];
  const finding = find(report({ accounts }), "Credit utilisation");
  expect(finding.level).toBe("Watch");
  expect(finding.lines.at(-1)).toContain("₹30,000 on that card. Paying ₹21,000");
});

test("closed cards and cards without a limit are left out of utilisation", () => {
  const accounts = [account(), account({ status: "Closed", balance: 99000 }), account({ creditLimit: null, balance: 99000 })];
  const finding = find(report({ accounts }), "Credit utilisation");
  expect(finding.level).toBe("Good");
  expect(finding.lines.at(-1)).toContain("left out 1 card");
  expect(find(report({ accounts: [account({ isCard: false })] }), "Credit utilisation").level).toBe("Not applicable");
});

test.each([
  ["000", "2026-11", "Good"],
  ["XXX", "2026-11", "Good"],
  ["STD", "2026-11", "Good"],
  ["001", "2026-01", "Fix"],
  ["001", "2025-12", "Watch"],
  ["089", "2024-01", "Watch"],
  ["090", "2024-01", "Fix"],
  ["SUB", "2024-01", "Fix"],
])("payment code %s in %s is %s", (code, month, level) => {
  expect(find(report({ accounts: [account({ history: [{ month, code }] })] }), "Payment history").level).toBe(level);
});

test.each([[{ overdue: 1 }], [{ writtenOff: 5000 }], [{ settled: 5000 }]])("%j needs fixing", (changes) => {
  expect(find(report({ accounts: [account(changes)] }), "Payment history").level).toBe("Fix");
});

test.each([["2023-12-25", "Good"], ["2023-12-26", "Watch"]])("an oldest account from %s is %s", (opened, level) => {
  expect(find(report({ accounts: [account({ opened })] }), "Age of credit").level).toBe(level);
});

test("enquiries count for 6 months, and 3 are worth watching", () => {
  const on = (...dates: string[]) => report({ enquiries: dates.map((date) => ({ lender: "AXIS BANK LTD", date, purpose: "Credit Card", amount: 1 })) });
  expect(find(on("2026-12-01", "2026-11-01"), "Credit enquiries").level).toBe("Good");
  expect(find(on("2026-12-01", "2026-11-01", "2026-06-26"), "Credit enquiries").level).toBe("Watch");
  expect(find(on("2026-12-01", "2026-11-01", "2026-06-25"), "Credit enquiries").level).toBe("Good");
});

test("an empty report has nothing to judge", () => {
  const empty = analyse(report({ score: null, accounts: [] }));
  expect(empty.findings.filter(({ level }) => level === "Not applicable")).toHaveLength(3);
  expect(empty.findings.at(-1)).toMatchObject({ factor: "Total debt", stats: [] });
});

test("STD is shown as a good status, and never as on time or a question mark", () => {
  expect(toMark("STD")).toEqual({ status: "standard", text: "STD" });
  expect(toMark("ABC")).toEqual({ status: "unclear", text: "ABC" });
  const { level, lines } = find(report({ accounts: [account({ history: [{ month: "2026-11", code: "STD" }, { month: "2026-10", code: "ABC" }] })] }), "Payment history");
  expect(level).toBe("Good");
  expect(lines.join(" ")).toMatch(/1 month is marked STD.*good status.*within 90 days.*1 month has a code we don't recognise/);
});

test("months are counted in full", () => {
  expect(monthsBetween("2026-01-31", "2026-02-28")).toBe(0);
  expect(monthsBetween("2025-12-25", "2026-12-25")).toBe(12);
});
