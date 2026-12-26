import { useSyncExternalStore } from "react";
import type { ActionId, Flag } from "./actions";
import { DEMO_USERS, isDemoUser, type DemoUserId } from "./demo-users";
import type { DisputeFacts, DisputeProgress } from "./disputes";
import type { CreditReport } from "./report";

export type Message = { id: string; role: "user" | "assistant"; text: string };
export type Path = "report" | "new";
export type Chat = {
  id: string;
  userId: DemoUserId;
  title: string;
  path: Path;
  createdAt: string;
  messages: Message[];
  /** When the user agreed to have the report fetched. */
  consentAt?: string;
  reportId?: string;
};
export type SavedReport = {
  id: string;
  userId: DemoUserId;
  data: CreditReport;
  /** What the user says is wrong. Empty means nothing is wrong, and missing means they haven't answered. */
  flags?: Flag[];
  done?: ActionId[];
};
/** A day the user entered. It repeats monthly and isn't tied to one report, so it stays when a newer report arrives. */
export type PaymentDate = { userId: DemoUserId; account: string; kind: "due date" | "statement date"; day: number; emi?: number | null };
export type Dispute = { id: string; userId: DemoUserId; reportId: string; createdAt: string } & DisputeFacts & DisputeProgress;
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

type NewMessage = Omit<Message, "id">;
const withIds = (messages: NewMessage[]): Message[] => messages.map((message) => ({ id: newId(), ...message }));

export function createChat(path: Path, title: string, messages: NewMessage[]): string {
  const { userId } = getState();
  if (!userId) throw new Error("Sign in before starting a chat");
  const chat: Chat = {
    id: newId(),
    userId,
    title,
    path,
    createdAt: new Date().toISOString(),
    messages: withIds(messages),
  };
  update((current) => ({ ...current, chats: [chat, ...current.chats] }));
  return chat.id;
}

export const deleteChat = (id: string) =>
  update((current) => ({ ...current, chats: current.chats.filter((chat) => chat.id !== id) }));

const changeChat = (state: AppState, id: string, change: (chat: Chat) => Partial<Chat>): AppState => ({
  ...state,
  chats: state.chats.map((chat) => (chat.id === id ? { ...chat, ...change(chat) } : chat)),
});

export const giveConsent = (chatId: string) =>
  update((current) => changeChat(current, chatId, () => ({ consentAt: new Date().toISOString() })));

/** Does nothing if the chat was deleted while its report was on the way. */
export function addReport(chatId: string, data: CreditReport, messages: NewMessage[]) {
  const chat = getState().chats.find(({ id }) => id === chatId);
  if (!chat) return;
  const report: SavedReport = { id: newId(), userId: chat.userId, data };
  update((current) => ({
    ...changeChat(current, chatId, (chat) => ({ reportId: report.id, messages: [...chat.messages, ...withIds(messages)] })),
    reports: [report, ...current.reports],
  }));
}

const changeReport = (id: string, change: (report: SavedReport) => Partial<SavedReport>) =>
  update((current) => ({ ...current, reports: current.reports.map((report) => (report.id === id ? { ...report, ...change(report) } : report)) }));

export const setFlags = (reportId: string, flags?: Flag[]) => changeReport(reportId, () => ({ flags }));

export const setDone = (reportId: string, action: ActionId, isDone: boolean) =>
  changeReport(reportId, ({ done = [] }) => ({ done: [...done.filter((id) => id !== action), ...(isDone ? [action] : [])] }));

const isSameDate = (a: PaymentDate, b: Omit<PaymentDate, "userId" | "day">, userId: DemoUserId | null) =>
  a.userId === userId && a.account === b.account && a.kind === b.kind;

/** Replaces the day saved earlier for the same account and kind. */
export const saveDate = (date: Omit<PaymentDate, "userId">) =>
  update((current) =>
    current.userId ? { ...current, dates: [...current.dates.filter((item) => !isSameDate(item, date, current.userId)), { ...date, userId: current.userId }] } : current,
  );

export const removeDate = (date: PaymentDate) =>
  update((current) => ({ ...current, dates: current.dates.filter((item) => !isSameDate(item, date, current.userId)) }));

/** Returns the dispute's ID. Opens the existing one if the same problem is already being handled. */
export function openDispute(reportId: string, facts: DisputeFacts): string {
  const { userId, disputes } = getState();
  if (!userId) throw new Error("Sign in before opening a dispute");
  const existing = disputes.find(
    (item) => item.userId === userId && item.account === facts.account && item.issue === facts.issue && (!item.result || item.reportId === reportId),
  );
  if (existing) return existing.id;
  const dispute: Dispute = { ...facts, id: newId(), userId, reportId, createdAt: new Date().toISOString(), proof: [], correction: "" };
  update((current) => ({ ...current, disputes: [dispute, ...current.disputes] }));
  return dispute.id;
}

export const changeDispute = (id: string, change: Partial<DisputeProgress>) =>
  update((current) => ({ ...current, disputes: current.disputes.map((item) => (item.id === id ? { ...item, ...change } : item)) }));

export const deleteDispute = (id: string) =>
  update((current) => ({ ...current, disputes: current.disputes.filter((item) => item.id !== id) }));

/** Our own reference, only for use inside this app. CIBIL gives the official one. */
export const disputeCode = (id: string) => `CC-${id.slice(0, 6).toUpperCase()}`;

export const setSidebarCollapsed = (sidebarCollapsed: boolean) => update((current) => ({ ...current, sidebarCollapsed }));
