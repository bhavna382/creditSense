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
  const first = store.createChat("report", "First", [{ role: "user", text: "Hi" }]);
  const second = store.createChat("new", "Second", []);
  store = await refresh();
  expect(store.getState().chats.map((chat) => chat.id)).toEqual([second, first]);
  expect(store.getState().chats[1].messages[0]).toMatchObject({ role: "user", text: "Hi" });
});

test("deleting a chat leaves the others", async () => {
  let store = await refresh();
  store.signIn("ananya");
  const keep = store.createChat("new", "Keep", []);
  store.deleteChat(store.createChat("new", "Remove", []));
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
  store.createChat("new", "Unsaved", []);
  expect(store.getState().chats).toHaveLength(1);
});

test("an unknown saved user is signed out", async () => {
  const { parseState } = await refresh();
  expect(parseState('{"userId":"nobody","chats":[]}').userId).toBeNull();
});

test("each user sees only their own chats and reports", async () => {
  let store = await refresh();
  store.signIn("ananya");
  const id = store.createChat("report", "Ananya's chat", []);
  store.addReport(id, { score: 642 } as CreditReport, []);
  store.signIn("rahul");
  expect(store.sessionOf(store.getState())).toMatchObject({ user: { name: "Rahul" }, chats: [], reports: [] });
  store.signOut();
  store = await refresh();
  expect(store.sessionOf(store.getState())).toBeNull();
  expect(() => store.createChat("new", "Nobody's chat", [])).toThrow();
  store.signIn("ananya");
  expect(store.sessionOf(store.getState())).toMatchObject({ chats: [{ id }], reports: [{ userId: "ananya" }] });
});

test("a report is linked to its chat, and ignored if the chat is gone", async () => {
  let store = await refresh();
  store.signIn("ananya");
  const report = { score: 642 } as CreditReport;
  const id = store.createChat("report", "Report", []);
  store.giveConsent(id);
  store.addReport(id, report, [{ role: "assistant", text: "Done" }]);
  store.addReport("deleted", report, []);
  store = await refresh();
  const { chats, reports } = store.getState();
  expect(reports).toHaveLength(1);
  expect(chats[0]).toMatchObject({ reportId: reports[0].id, consentAt: expect.any(String), messages: [{ text: "Done" }] });
});

test("flagged errors and finished actions survive a refresh", async () => {
  let store = await refresh();
  store.signIn("ananya");
  store.addReport(store.createChat("report", "Report", []), { score: 642 } as CreditReport, []);
  const { id } = store.getState().reports[0];
  expect(store.getState().reports[0].flags).toBeUndefined();
  store.setFlags(id, [{ accountId: "T001", issue: "balance" }]);
  store.setDone(id, "overdue", true);
  store.setDone(id, "overdue", true);
  store.setDone(id, "autopay", true);
  store.setDone(id, "autopay", false);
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
  const id = store.openDispute("r1", facts);
  expect(store.openDispute("r2", facts)).toBe(id);
  expect(store.openDispute("r1", { ...facts, issue: "status" })).not.toBe(id);
  store.changeDispute(id, { raisedOn: "2026-12-26", reference: "77" });
  store = await refresh();
  expect(store.sessionOf(store.getState())!.disputes.find((item) => item.id === id)).toMatchObject({ raisedOn: "2026-12-26", reference: "77", proof: [] });
  store.changeDispute(id, { result: "corrected" });
  expect(store.openDispute("r1", facts)).toBe(id);
  expect(store.openDispute("r2", facts)).not.toBe(id);
  store.deleteDispute(id);
  expect(store.getState().disputes).toHaveLength(2);
  store.signIn("rahul");
  expect(store.sessionOf(store.getState())!.disputes).toEqual([]);
});
