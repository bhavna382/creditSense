import { expect, test } from "vitest";
import { fetchReport } from "@/server/bureau/client";
import { nameOf } from "./actions";
import { availableButtons, cleanButtons, hideIdentity, layOutAnswer, linkOf, unknownNumbers, type Session } from "./assistant";
import { briefing } from "./briefing";
import { DEMO_USERS, type DemoUserId } from "./demo-users";
import type { SavedReport } from "./store";

async function session(id: DemoUserId, extra: Partial<SavedReport> = {}): Promise<Session> {
  const data = await fetchReport(id);
  return { user: DEMO_USERS.find((user) => user.id === id)!, messages: [], dates: [], disputes: [], reports: [{ id: "r", userId: id, data, ...extra }] };
}
const TODAY = "2026-12-26";

test.each(["rahul", "ananya", "kabir"] as const)("%s's briefing has no personal details", async (id) => {
  const user = await session(id);
  const { data } = user.reports[0];
  const text = briefing(user, TODAY);
  const secrets = [...data.name.split(" "), user.user.name, data.controlNumber, data.profile?.phone, data.profile?.pan, ...data.accounts.map(({ numberEnding }) => `(${numberEnding})`)];
  for (const secret of secrets) if (secret) expect(text.toLowerCase()).not.toContain(secret.toLowerCase());
  expect(text).toContain(data.score === null ? "none yet" : String(data.score));
});

test("the briefing follows our next steps and the user's answers", async () => {
  const user = await session("ananya", { checked: true, done: ["reminders"] });
  const account = nameOf(user.reports[0].data.accounts.find(({ id }) => id === "T001")!);
  const text = briefing({ ...user, disputes: [{ id: "d", userId: "ananya", createdAt: "2026-12-20T10:00:00.000Z", account, raisedOn: "2026-12-20" }] }, TODAY);
  expect(text).toContain("the user has disputed this");
  expect(text).toContain("24 days left");
  expect(text).not.toContain('button "overdue"');
  expect(text).not.toContain('button "reminders"');
  expect(text).toContain("Reasons to wait");
  expect(text).not.toContain("Check your report for mistakes");
  expect(briefing(await session("ananya"), TODAY)).toMatch(/most important first:\n- button "report": Check your report/);
  const nothing = briefing({ ...(await session("ananya")), reports: [] }, TODAY);
  expect(nothing).toContain("hasn't fetched");
});

test("the chat still knows what is hurting the score after the user has seen it", async () => {
  expect(briefing(await session("ananya", { checked: true, done: ["overdue", "autopay"] }), TODAY)).toMatch(/button "overdue"(?![^]*button "autopay")/);
});

test("only buttons that work for this user are offered", async () => {
  expect(availableButtons({ ...(await session("ananya")), reports: [] })).toEqual(["fetch", "dispute", "cards", "emi", "loans", "basics"]);
  expect(availableButtons(await session("ananya"))).toEqual(expect.arrayContaining(["overdue", "utilisation", "dispute", "report"]));
  const kabir = availableButtons(await session("kabir"));
  expect(kabir).not.toContain("overdue");
});

test("made-up buttons and details are dropped", () => {
  const clean = (raw: Parameters<typeof cleanButtons>[0]) => cleanButtons(raw, ["dispute", "emi", "cards", "basics"]);
  expect(clean([{ id: "pay-now" }, { id: "overdue" }, { id: "cards" }, { id: "cards" }])).toEqual([{ id: "cards" }]);
  expect(clean([{ id: "dispute", amount: 5 }])).toEqual([{ id: "dispute" }]);
  expect(clean([{ id: "emi", amount: 500000, rate: 99, months: 36 }])).toEqual([{ id: "emi", amount: 500000, months: 36 }]);
});

test("buttons lead to the right place", () => {
  expect(linkOf({ id: "emi", amount: 500000, months: 36 })).toBe("/toolkit/emi?amount=500000&months=36");
  expect(linkOf({ id: "emi" })).toBe("/toolkit/emi");
  expect(linkOf({ id: "report" })).toBe("/home/report");
  expect(linkOf({ id: "dispute" })).toBe("/home/disputes");
  expect(linkOf({ id: "overdue" })).toBeUndefined();
});

test("personal details the user types are hidden, but amounts are kept", () => {
  expect(hideIdentity("I'm Ananya Iyer, PAN abcde1234f, call +91 98765 43210 or a.iyer@okaxis", ["Ananya", "ANANYA IYER"])).toBe("I'm [name] [name], PAN [hidden], call [hidden] or [hidden]");
  expect(hideIdentity("Card 4111 1111 1111 1111 and Aadhaar 1234-5678-9012")).toBe("Card [hidden] and Aadhaar [hidden]");
  const amounts = "A loan of ₹50,00,000 or 5000000 at 8.5% for 240 months from 2 December 2026";
  expect(hideIdentity(amounts, ["Ananya"])).toBe(amounts);
});

test("numbers the AI wasn't given are caught", () => {
  const given = "Overdue ₹8,450. Card use 78%. Loan of 5 lakh. Score 642. Limit 30%.";
  expect(unknownNumbers("Pay ₹8,450. You use 78% of ₹5,00,000 and your score is 642. Do 3 things in 30 days.", given)).toEqual([]);
  expect(unknownNumbers("Your score will be 750.", given)).toEqual(["750"]);
  expect(unknownNumbers("Pay ₹50 or 12% now", given)).toEqual(["₹50", "12%"]);
  expect(unknownNumbers("That is 0.5 crore", given)).toEqual(["0.5 crore"]);
});

test("steps in a plan go on their own lines", () => {
  expect(layOutAnswer("Your plan: 1. Pay ₹8,450. 2. Use 30%.")).toBe("Your plan:\n1. Pay ₹8,450.\n2. Use 30%.");
  expect(layOutAnswer("You had 2. That is fine.")).toBe("You had 2. That is fine.");
});
