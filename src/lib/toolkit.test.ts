import { expect, test } from "vitest";
import { fetchReport } from "@/server/bureau/client";
import { nameOf } from "./actions";
import { CARDS, explainCard, findCards, reasonsToWait, type Answers } from "./cards";
import { calculateEmi, isValid, startLoan } from "./emi";
import type { SavedReport } from "./store";

const answers = (change: Partial<Answers>): Answers => ({ score: null, age: 21, income: 40000, work: "Salaried", deposit: 0, ...change });
const best = (change: Partial<Answers>) => findCards(answers(change)).map(({ id }) => id);
const saved = async (user: "rahul" | "ananya" | "kabir", after?: string) => ({ data: await fetchReport(user, after) }) as SavedReport;

test("a new user first sees the card with the largest deposit they can cover", () => {
  const small = ["suryoday-platinum", "utkarsh-supercard"];
  expect(best({ deposit: 0 })).toEqual([]);
  expect(best({ deposit: 1000 })).toEqual(small);
  expect(best({ deposit: 10000 })).toEqual(["kotak-dream", ...small]);
  expect(best({ deposit: 15000 })).toEqual(["hdfc-pixel-go", "kotak-dream", ...small]);
  expect(best({ deposit: 20000 })).toEqual(["idfc-wow", "hdfc-pixel-go", "kotak-dream", ...small]);
  expect(best({ deposit: 50000 })).toEqual(["icici-platinum", "sbi-unnati", "idfc-wow", "hdfc-pixel-go", "kotak-dream", ...small]);
});

test("cards without a deposit need a high score and enough income", () => {
  expect(best({ score: 782 })).toEqual(["idfc-millennia", "icici-platinum-chip", "sbi-simplysave", "icici-amazon"]);
  expect(best({ score: 782, income: 25000 })).toEqual(["idfc-millennia", "icici-platinum-chip", "sbi-simplysave"]);
  expect(best({ score: 782, income: 20000 })).toEqual(["icici-platinum-chip", "sbi-simplysave"]);
  expect(best({ score: 782, income: 1 })).toEqual(["sbi-simplysave"]);
  expect(best({ score: 749 })).toEqual([]);
  expect(best({ score: 782, income: 0 })).toEqual([]);
});

test("only an answer that breaks a published condition hides a card", () => {
  expect(best({ score: 782, work: "Student" })).toEqual(["idfc-millennia", "sbi-simplysave", "icici-amazon"]);
  expect(best({ score: 782, age: 18 })).not.toContain("icici-platinum-chip");
  expect(best({ score: 782, age: 18 })).toContain("idfc-millennia");
  expect(best({ score: 782, age: 66 })).not.toContain("icici-platinum-chip");
  expect(best({ score: 782, age: 0, deposit: 50000 })).toEqual([]);
});

test("not being sure of a score hides nothing, but deposit cards come first", () => {
  expect(best({ score: "unsure" })).toEqual(best({ score: 782 }));
  expect(best({ score: "unsure", deposit: 20000 })[0]).toBe("idfc-wow");
  expect(best({ score: 782, deposit: 20000 })[0]).toBe("idfc-millennia");
});

test("a card that is only by invitation is never the recommended one while another fits", () => {
  expect(best({ score: 782, deposit: 50000 }).at(-1)).toBe("icici-amazon");
});

test("the reason matches the user's situation", () => {
  const wow = CARDS.find(({ id }) => id === "idfc-wow")!;
  expect(explainCard(wow, answers({}))).toContain("don't have a score yet");
  expect(explainCard(wow, answers({ score: 668 }))).toContain("below 750");
  expect(explainCard(CARDS.find(({ id }) => id === "idfc-millennia")!, answers({ score: 782 }))).toContain("You meet the income");
  const noIncomeRule = explainCard(CARDS.find(({ id }) => id === "sbi-simplysave")!, answers({ score: 782 }));
  expect(noIncomeRule).toContain("doesn't publish a minimum income");
  expect(noIncomeRule).not.toContain("no yearly fee");
});

test("every card has an official https link and either a deposit or an income rule", () => {
  for (const { url, deposit, income } of CARDS) {
    expect(new URL(url).hostname).toMatch(/(\.bank\.in|sbicard\.com)$/);
    expect(Boolean(deposit) !== (income !== undefined)).toBe(true);
  }
});

test("users with overdue payments or many enquiries are told to wait", async () => {
  const ananya = await saved("ananya");
  const account = nameOf(ananya.data.accounts.find(({ id }) => id === "T001")!);
  expect(reasonsToWait(ananya, [], "2026-12-26")).toHaveLength(2);
  expect(reasonsToWait(ananya, [{ account, raisedOn: "2026-12-26" }], "2026-12-26")).toHaveLength(1);
  expect(reasonsToWait(await saved("ananya", "2026-12-25"), [], "2026-12-26")).toHaveLength(1);
  expect(reasonsToWait(await saved("kabir"), [], "2026-12-26")).toEqual([]);
  expect(reasonsToWait(undefined, [], "2026-12-26")).toEqual([]);
});

test("EMI matches known values", () => {
  expect(calculateEmi({ amount: 100000, rate: 12, months: 12 }).emi).toBeCloseTo(8884.88, 2);
  expect(calculateEmi({ amount: 5000000, rate: 8.5, months: 240 }).emi).toBeCloseTo(43391.16, 1);
  expect(calculateEmi({ amount: 12000, rate: 0, months: 12 })).toEqual({ emi: 1000, interest: 0, total: 12000 });
});

test("a longer loan has a smaller EMI but costs more", () => {
  const [short, long] = [24, 48].map((months) => calculateEmi({ amount: 300000, rate: 14, months }));
  expect(short.emi).toBeGreaterThan(long.emi);
  expect(short.interest).toBeLessThan(long.interest);
});

test("impossible loans are refused", () => {
  const loan = { amount: 100000, rate: 12, months: 12 };
  for (const change of [{ amount: 0 }, { rate: 41 }, { rate: -1 }, { months: 2 }, { months: 12.5 }, { amount: NaN }]) expect(isValid({ ...loan, ...change })).toBe(false);
});

test("the calculator starts with the numbers in the link, and ignores bad ones", () => {
  expect(startLoan({ amount: "500000", rate: "11", months: "36" })).toEqual({ amount: 500000, rate: 11, months: 36 });
  expect(startLoan({ amount: "abc", rate: "99", months: ["1", "2"] })).toEqual({ amount: 100000, rate: 12, months: 12 });
  expect(startLoan({ rate: "0" })).toEqual({ amount: 100000, rate: 0, months: 12 });
});
