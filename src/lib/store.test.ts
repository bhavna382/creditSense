import { beforeEach, expect, test, vi } from "vitest";
import type { CreditReport } from "./report";

const saved = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (key: string) => saved.get(key) ?? null,
  setItem: (key: string, value: string) => void saved.set(key, value),
});

/** A fresh import behaves like a page refresh: memory is lost, storage is kept. */
const refresh = () => (vi.resetModules(), import("./store"));

beforeEach(() => saved.clear());

test("chats survive a refresh, newest first", async () => {
  let store = await refresh();
  store.signIn("ananya");
  const first = store.createChat("Hi");
  const second = store.createChat("Second");
  store = await refresh();
  expect(store.getState().chats.map((chat) => chat.id)).toEqual([second, first]);
  expect(store.getState().chats[1].messages[0]).toMatchObject({ role: "user", text: "Hi" });
});

test("a report fetched on Home is saved with the consent and without a chat", async () => {
  let store = await refresh();
  store.signIn("ananya");
  store.saveFirstReport("ananya", { score: 642 } as CreditReport, "2026-12-26T10:00:00.000Z");
  store = await refresh();
  const { chats, reports } = store.getState();
  expect(chats).toEqual([]);
  expect(reports).toMatchObject([{ userId: "ananya", consentAt: "2026-12-26T10:00:00.000Z", fetchedAt: expect.any(String) }]);
});

test("a problem found on the full report is saved once, beside the others", async () => {
  const store = await refresh();
  store.signIn("ananya");
  store.saveFirstReport("ananya", { score: 642 } as CreditReport, "2026-12-26T10:00:00.000Z");
  const { id } = store.getState().reports[0];
  const flags = () => store.getState().reports[0].flags;
  store.setFlags(id, []);
  store.addFlag(id, { accountId: "T001", issue: "balance" });
  store.addFlag(id, { accountId: "T001", issue: "balance" });
  store.addFlag(id, { accountId: "T001", issue: "status" });
  expect(flags()).toEqual([{ accountId: "T001", issue: "balance" }, { accountId: "T001", issue: "status" }]);
});

test("deleting a chat leaves the others", async () => {
  let store = await refresh();
  store.signIn("ananya");
  const keep = store.createChat("Keep");
  store.deleteChat(store.createChat("Remove"));
  store = await refresh();
  expect(store.getState().chats.map((chat) => chat.id)).toEqual([keep]);
});

test.each([null, "", "{broken", "null", "[]", '{"chats":"wrong"}', '{"chats":[],"reports":1}'])("damaged storage %j gives an empty state", async (raw) => {
  const { parseState } = await refresh();
  expect(parseState(raw)).toEqual({ userId: null, chats: [], reports: [], dates: [], disputes: [], sidebarCollapsed: false });
});

test("the app keeps working when storage is full", async () => {
  const store = await refresh();
  store.signIn("ananya");
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(localStorage, "setItem").mockImplementationOnce(() => {
    throw new Error("QuotaExceededError");
  });
  store.createChat("Unsaved");
  expect(store.getState().chats).toHaveLength(1);
});

test("an unknown saved user is signed out", async () => {
  const { parseState } = await refresh();
  expect(parseState('{"userId":"nobody","chats":[]}').userId).toBeNull();
});

test("each user sees only their own chats and reports", async () => {
  let store = await refresh();
  store.signIn("ananya");
  const id = store.createChat("Ananya's chat");
  store.saveFirstReport("ananya", { score: 642 } as CreditReport, "2026-12-26T10:00:00.000Z");
  store.signIn("rahul");
  expect(store.sessionOf(store.getState())).toMatchObject({ user: { name: "Rahul" }, chats: [], reports: [] });
  store.signOut();
  store = await refresh();
  expect(store.sessionOf(store.getState())).toBeNull();
  expect(() => store.createChat("Nobody's chat")).toThrow();
  store.signIn("ananya");
  expect(store.sessionOf(store.getState())).toMatchObject({ chats: [{ id }], reports: [{ userId: "ananya" }] });
});

test("an answer keeps its buttons, and is ignored if the chat is gone", async () => {
  let store = await refresh();
  store.signIn("ananya");
  const id = store.createChat("Why is my score low? ".repeat(10));
  store.addMessage(id, { role: "assistant", text: "Because", buttons: [{ id: "overdue" }] });
  store.addMessage("deleted", { role: "assistant", text: "Lost" });
  store = await refresh();
  const { chats } = store.getState();
  expect(chats).toHaveLength(1);
  expect(chats[0].title.length).toBeLessThan(65);
  expect(chats[0].messages).toMatchObject([{ role: "user" }, { text: "Because", buttons: [{ id: "overdue" }] }]);
});

test("undo clears a finished step from every report", async () => {
  const { store, later, latest, session } = await ananyaWithReport();
  store.setDone(latest().id, ["reminders", "autopay:Loan (1)"], true);
  store.refreshReport("ananya", later);
  store.undoDone(["reminders"]);
  expect(session().reports.map(({ done }) => done)).toEqual([["autopay:Loan (1)"], ["autopay:Loan (1)"]]);
  expect(session().reports.flatMap(({ doneAt = {} }) => Object.keys(doneAt))).not.toContain("reminders");
});

test("flagged errors and finished actions survive a refresh", async () => {
  let store = await refresh();
  store.signIn("ananya");
  store.saveFirstReport("ananya", { score: 642 } as CreditReport, "2026-12-26T10:00:00.000Z");
  const { id } = store.getState().reports[0];
  expect(store.getState().reports[0].flags).toBeUndefined();
  store.setFlags(id, [{ accountId: "T001", issue: "balance" }]);
  store.setDone(id, ["overdue"], true);
  store.setDone(id, ["overdue"], true);
  store.setDone(id, ["autopay"], true);
  store.setDone(id, ["autopay"], false);
  store = await refresh();
  expect(store.getState().reports[0]).toMatchObject({ flags: [{ accountId: "T001", issue: "balance" }], done: ["overdue"] });
  store.setFlags(id);
  store = await refresh();
  expect(store.getState().reports[0].flags).toBeUndefined();
});

test("payment dates survive a refresh, replace the old day, and stay private to each user", async () => {
  let store = await refresh();
  const loan = { account: "Loan (1)", kind: "due date" as const, emi: 8450 };
  store.signIn("rahul");
  store.saveDate({ ...loan, day: 9 });
  store.signIn("ananya");
  store.saveDate({ ...loan, day: 5 });
  store.saveDate({ ...loan, day: 7 });
  store.saveDate({ ...loan, kind: "statement date", day: 20 });
  store = await refresh();
  const days = () => store.sessionOf(store.getState())!.dates.map(({ day }) => day);
  expect(days()).toEqual([7, 20]);
  store.removeDate(store.sessionOf(store.getState())!.dates[0]);
  expect(days()).toEqual([20]);
  store.signIn("rahul");
  expect(days()).toEqual([9]);
});

test("data saved before payment dates existed still loads", async () => {
  const { parseState } = await refresh();
  expect(parseState('{"userId":"ananya","chats":[],"reports":[]}').dates).toEqual([]);
  expect(parseState('{"chats":[],"reports":[],"dates":5}').dates).toEqual([]);
});

test("a dispute is opened once, survives a refresh, and can be reopened in a newer report after it ends", async () => {
  let store = await refresh();
  store.signIn("ananya");
  const facts = { account: "Loan (1)", lender: "Bank", issue: "balance" as const, reportDate: "2026-12-25", name: "A", facts: [] };
  const id = store.openDispute(facts);
  expect(store.openDispute({ ...facts, reportDate: "2027-02-10" })).toBe(id);
  expect(store.openDispute({ ...facts, issue: "status" })).not.toBe(id);
  store.changeDispute(id, { raisedOn: "2026-12-26", reference: "77" });
  store = await refresh();
  expect(store.sessionOf(store.getState())!.disputes.find((item) => item.id === id)).toMatchObject({ raisedOn: "2026-12-26", reference: "77", proof: [] });
  store.changeDispute(id, { result: "corrected" });
  expect(store.openDispute(facts)).toBe(id);
  expect(store.openDispute({ ...facts, reportDate: "2027-02-10" })).not.toBe(id);
  store.deleteDispute(id);
  expect(store.getState().disputes).toHaveLength(2);
  store.signIn("rahul");
  expect(store.sessionOf(store.getState())!.disputes).toEqual([]);
});

/** Real demo reports, because carrying answers over depends on their accounts. */
async function ananyaWithReport() {
  const { fetchReport } = await import("@/server/bureau/client");
  const [first, later] = [await fetchReport("ananya"), await fetchReport("ananya", "2026-12-25")];
  const store = await refresh();
  store.signIn("ananya");
  store.saveFirstReport("ananya", first, "2026-12-26T10:00:00.000Z");
  const session = () => store.sessionOf(store.getState())!;
  return { store, first, later, session, latest: () => store.latestReport(session().reports)! };
}

test("a newer report keeps flagged accounts and habits, but not payments marked as done", async () => {
  const { store, later, session, latest } = await ananyaWithReport();
  store.setFlags(latest().id, [{ accountId: "T004", issue: "unknown" }]);
  store.setDone(latest().id, ["overdue"], true);
  store.setDone(latest().id, ["autopay:Bank loan (1)", "reminders"], true);
  store.refreshReport("ananya", later);
  expect(session().reports).toHaveLength(2);
  expect(latest()).toMatchObject({ data: { score: 668 }, flags: [{ accountId: "T004", issue: "unknown" }], done: ["autopay:Bank loan (1)", "reminders"] });
});

test("a corrected problem is not carried over, and nothing flagged means asking again", async () => {
  const { describeDispute } = await import("./disputes");
  const { store, first, later, latest } = await ananyaWithReport();
  const flag = { accountId: "T001", issue: "balance" as const };
  store.setFlags(latest().id, [flag]);
  store.changeDispute(store.openDispute(describeDispute(first, flag)), { result: "corrected" });
  store.refreshReport("ananya", later);
  expect(latest().data.score).toBe(668);
  expect(latest().flags).toBeUndefined();
});

test("fetching the same report again keeps every answer", async () => {
  const { store, first, latest } = await ananyaWithReport();
  store.setFlags(latest().id, []);
  store.setDone(latest().id, ["overdue"], true);
  const before = latest();
  store.saveFirstReport("ananya", first, "2026-12-26T10:00:00.000Z");
  expect(latest().id).not.toBe(before.id);
  expect(latest()).toMatchObject({ flags: [], done: ["overdue"], doneAt: before.doneAt });
});

test("deleting my data leaves other users alone, and a late refresh can't bring it back", async () => {
  const { store, later, session } = await ananyaWithReport();
  store.saveDate({ account: "Loan (1)", kind: "due date", day: 5 });
  store.signIn("rahul");
  store.createChat("Rahul's");
  store.signIn("ananya");
  store.deleteMyData();
  store.refreshReport("ananya", later);
  expect(session()).toMatchObject({ user: { id: "ananya" }, chats: [], reports: [], dates: [], disputes: [] });
  store.signIn("rahul");
  expect(session().chats).toHaveLength(1);
});
