import { useSyncExternalStore } from "react";
import { isHabit, nameOf, type Flag } from "./actions";
import type { Button } from "./assistant";
import { DEMO_USERS, isDemoUser, type DemoUserId } from "./demo-users";
import { describeDispute, findDispute, type DisputeFacts, type DisputeProgress } from "./disputes";
import { latestReport, type CreditReport } from "./report";

export { latestReport };

export type Message = { id: string; role: "user" | "assistant"; text: string; buttons?: Button[] };
export type Chat = {
  id: string;
  userId: DemoUserId;
  title: string;
  createdAt: string;
  messages: Message[];
};
export type SavedReport = {
  id: string;
  userId: DemoUserId;
  data: CreditReport;
  /** What the user says is wrong. Empty means nothing is wrong, and missing means they haven't answered. */
  flags?: Flag[];
  /** See `doneKeys` in actions.ts. */
  done?: string[];
  doneAt?: Record<string, string>;
  fetchedAt?: string;
  /** When the user agreed to have it fetched. */
  consentAt?: string;
};
/** A day the user entered. It repeats monthly and isn't tied to one report, so it stays when a newer report arrives. */
export type PaymentDate = { userId: DemoUserId; account: string; kind: "due date" | "statement date"; day: number; emi?: number | null; savedAt?: string };
export type Dispute = { id: string; userId: DemoUserId; createdAt: string } & DisputeFacts & DisputeProgress;
export type AppState = { userId: DemoUserId | null; chats: Chat[]; reports: SavedReport[]; dates: PaymentDate[]; disputes: Dispute[]; sidebarCollapsed: boolean };

export const STORAGE_KEY = "credit-coach:v2";
const EMPTY: AppState = { userId: null, chats: [], reports: [], dates: [], disputes: [], sidebarCollapsed: false };

let state: AppState | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

/** Falls back to an empty state if the saved data is missing or damaged. */
export function parseState(raw: string | null): AppState {
  try {
    const saved = { ...EMPTY, ...JSON.parse(raw ?? "null") };
    if (!Array.isArray(saved.chats) || !Array.isArray(saved.reports)) return EMPTY;
    const list = (value: unknown) => (Array.isArray(value) ? value : []);
    return { ...saved, dates: list(saved.dates), disputes: list(saved.disputes), userId: isDemoUser(saved.userId) ? saved.userId : null };
  } catch {
    return EMPTY;
  }
}

export const getState = (): AppState => (state ??= parseState(localStorage.getItem(STORAGE_KEY)));

function update(change: (current: AppState) => AppState) {
  state = change(getState());
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error("Could not save to browser storage", error);
  }
  notify();
}

function onOtherTabChange(event: StorageEvent) {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  state = null;
  notify();
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onOtherTabChange);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onOtherTabChange);
  };
}

/** Returns null until the browser's saved data is available. */
export const useAppState = () => useSyncExternalStore<AppState | null>(subscribe, getState, () => null);

/** The signed-in user with only their own data, or null if nobody is signed in. */
export function sessionOf(state: AppState | null) {
  const user = DEMO_USERS.find(({ id }) => id === state?.userId);
  if (!state || !user) return null;
  const mine = (item: { userId: DemoUserId }) => item.userId === user.id;
  return { user, chats: state.chats.filter(mine), reports: state.reports.filter(mine), dates: state.dates.filter(mine), disputes: state.disputes.filter(mine) };
}

export const useSession = () => sessionOf(useAppState());

export const signIn = (userId: DemoUserId) => update((current) => ({ ...current, userId }));
export const signOut = () => update((current) => ({ ...current, userId: null }));

/** Unlike crypto.randomUUID, this also works when testing on a phone over plain http. */
export const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => byte.toString(16).padStart(2, "0")).join("");

const newMessage = (message: Omit<Message, "id">): Message => ({ id: newId(), ...message });
const MAX_TITLE = 60;

/** Starts a chat with the user's first question and returns its ID. */
export function createChat(question: string): string {
  const { userId } = getState();
  if (!userId) throw new Error("Sign in before starting a chat");
  const chat: Chat = {
    id: newId(),
    userId,
    title: question.length > MAX_TITLE ? `${question.slice(0, MAX_TITLE).trimEnd()}…` : question,
    createdAt: new Date().toISOString(),
    messages: [newMessage({ role: "user", text: question })],
  };
  update((current) => ({ ...current, chats: [chat, ...current.chats] }));
  return chat.id;
}

/** Does nothing if the chat was deleted while the answer was on the way. */
export const addMessage = (chatId: string, message: Omit<Message, "id">) =>
  update((current) => ({ ...current, chats: current.chats.map((chat) => (chat.id === chatId ? { ...chat, messages: [...chat.messages, newMessage(message)] } : chat)) }));

export const deleteChat = (id: string) =>
  update((current) => ({ ...current, chats: current.chats.filter((chat) => chat.id !== id) }));

/** Keeps the user's answers when their next report arrives, so an account they called wrong never asks for money again. */
function carryOver(current: AppState, userId: DemoUserId, data: CreditReport): Pick<SavedReport, "flags" | "done" | "doneAt"> {
  const mine = <T extends { userId: DemoUserId }>(items: T[]) => items.filter((item) => item.userId === userId);
  const previous = latestReport(mine(current.reports));
  if (!previous) return {};
  const { flags, done, doneAt } = previous;
  if (previous.data.date === data.date) return { flags, done, doneAt };

  const kept = (flags ?? []).flatMap((flag) => {
    const facts = describeDispute(previous.data, flag);
    const account = data.accounts.find((item) => nameOf(item) === facts.account);
    return account && findDispute(mine(current.disputes), facts)?.result !== "corrected" ? [{ ...flag, accountId: account.id }] : [];
  });
  return {
    flags: kept.length ? kept : undefined,
    done: done?.filter(isHabit),
    doneAt: doneAt && Object.fromEntries(Object.entries(doneAt).filter(([key]) => isHabit(key))),
  };
}

const newReport = (current: AppState, userId: DemoUserId, data: CreditReport): SavedReport => ({
  id: newId(),
  userId,
  data,
  fetchedAt: new Date().toISOString(),
  ...carryOver(current, userId, data),
});

/** Saves the report a user agreed to have fetched. */
export const saveFirstReport = (userId: DemoUserId, data: CreditReport, consentAt: string) =>
  update((current) => ({ ...current, reports: [{ ...newReport(current, userId, data), consentAt }, ...current.reports] }));

/** Saves a newer report. Does nothing if the user's data was deleted while it was on the way. */
export const refreshReport = (userId: DemoUserId, data: CreditReport) =>
  update((current) => (current.reports.some((report) => report.userId === userId) ? { ...current, reports: [newReport(current, userId, data), ...current.reports] } : current));

const changeReport = (id: string, change: (report: SavedReport) => Partial<SavedReport>) =>
  update((current) => ({ ...current, reports: current.reports.map((report) => (report.id === id ? { ...report, ...change(report) } : report)) }));

export const setFlags = (reportId: string, flags?: Flag[]) => changeReport(reportId, () => ({ flags }));

export const isSameFlag = (a: Flag, b: Flag) => a.accountId === b.accountId && a.issue === b.issue;

export const addFlag = (reportId: string, flag: Flag) =>
  changeReport(reportId, ({ flags = [] }) => ({ flags: [...flags.filter((item) => !isSameFlag(item, flag)), flag] }));

export const setDone = (reportId: string, keys: string[], isDone: boolean) =>
  changeReport(reportId, ({ done = [], doneAt = {} }) => {
    const others = Object.entries(doneAt).filter(([key]) => !keys.includes(key));
    const now = new Date().toISOString();
    return {
      done: [...done.filter((key) => !keys.includes(key)), ...(isDone ? keys : [])],
      doneAt: Object.fromEntries([...others, ...(isDone ? keys.map((key) => [key, now]) : [])]),
    };
  });

/** A newer report copies what was done before it, so this clears it from all of them. */
export const undoDone = (keys: string[]) =>
  update((current) => ({
    ...current,
    reports: current.reports.map((report) =>
      report.userId === current.userId
        ? { ...report, done: report.done?.filter((key) => !keys.includes(key)), doneAt: report.doneAt && Object.fromEntries(Object.entries(report.doneAt).filter(([key]) => !keys.includes(key))) }
        : report,
    ),
  }));

const isSameDate = (a: PaymentDate, b: Pick<PaymentDate, "account" | "kind">, userId: DemoUserId | null) =>
  a.userId === userId && a.account === b.account && a.kind === b.kind;

/** Replaces the day saved earlier for the same account and kind. */
export const saveDate = (date: Omit<PaymentDate, "userId" | "savedAt">) =>
  update((current) =>
    current.userId ? { ...current, dates: [...current.dates.filter((item) => !isSameDate(item, date, current.userId)), { ...date, userId: current.userId, savedAt: new Date().toISOString() }] } : current,
  );

export const removeDate = (date: PaymentDate) =>
  update((current) => ({ ...current, dates: current.dates.filter((item) => !isSameDate(item, date, current.userId)) }));

/** Returns the dispute's ID. Opens the existing one if the same problem is already being handled. */
export function openDispute(facts: DisputeFacts): string {
  const { userId, disputes } = getState();
  if (!userId) throw new Error("Sign in before opening a dispute");
  const existing = findDispute(disputes.filter((item) => item.userId === userId), facts);
  if (existing) return existing.id;
  const dispute: Dispute = { ...facts, id: newId(), userId, createdAt: new Date().toISOString(), proof: [], correction: "" };
  update((current) => ({ ...current, disputes: [dispute, ...current.disputes] }));
  return dispute.id;
}

export const changeDispute = (id: string, change: Partial<DisputeProgress>) =>
  update((current) => {
    const stamp = "raisedOn" in change || "result" in change ? { progressAt: new Date().toISOString() } : {};
    return { ...current, disputes: current.disputes.map((item) => (item.id === id ? { ...item, ...change, ...stamp } : item)) };
  });

export const deleteDispute = (id: string) =>
  update((current) => ({ ...current, disputes: current.disputes.filter((item) => item.id !== id) }));

/** Removes everything saved for the signed-in user. They stay signed in. */
export const deleteMyData = () =>
  update((current) => {
    const others = <T extends { userId: DemoUserId }>(items: T[]) => items.filter((item) => item.userId !== current.userId);
    return { ...current, chats: others(current.chats), reports: others(current.reports), dates: others(current.dates), disputes: others(current.disputes) };
  });

/** Our own reference, only for use inside this app. CIBIL gives the official one. */
export const disputeCode = (id: string) => `CC-${id.slice(0, 6).toUpperCase()}`;

export const setSidebarCollapsed = (sidebarCollapsed: boolean) => update((current) => ({ ...current, sidebarCollapsed }));
