import { useSyncExternalStore } from "react";
import { isHabit } from "./actions";
import type { Button } from "./assistant";
import { DEMO_USERS, isDemoUser, type DemoUserId } from "./demo-users";
import type { DisputeDetails } from "./disputes";
import { latestReport, type CreditReport } from "./report";

export { latestReport };

/** Each user has one conversation, which is all of their messages in order. */
export type Message = { id: string; userId: DemoUserId; role: "user" | "assistant"; text: string; buttons?: Button[] };
export type SavedReport = {
  id: string;
  userId: DemoUserId;
  data: CreditReport;
  /** The user has checked it for mistakes: they said it looks right, or raised a dispute. */
  checked?: boolean;
  /** See `doneKeys` in actions.ts. */
  done?: string[];
  doneAt?: Record<string, string>;
  fetchedAt?: string;
  /** When the user agreed to have it fetched. */
  consentAt?: string;
};
/** A day the user entered. It repeats monthly and isn't tied to one report, so it stays when a newer report arrives. */
export type PaymentDate = { userId: DemoUserId; account: string; kind: "due date" | "statement date"; day: number; emi?: number | null; savedAt?: string };
export type Dispute = { id: string; userId: DemoUserId; createdAt: string } & DisputeDetails;
export type AppState = { userId: DemoUserId | null; messages: Message[]; reports: SavedReport[]; dates: PaymentDate[]; disputes: Dispute[] };

export const STORAGE_KEY = "credit-coach:v2";
const EMPTY: AppState = { userId: null, messages: [], reports: [], dates: [], disputes: [] };

let state: AppState | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

/** Older versions kept a list of problems with the report. Only an empty one means it was checked and fine. */
const readReport = ({ flags, ...report }: SavedReport & { flags?: unknown[] }): SavedReport => (flags?.length === 0 ? { ...report, checked: true } : report);

/** Falls back to an empty state if the saved data is missing or damaged. */
export function parseState(raw: string | null): AppState {
  try {
    const { userId, reports, messages, dates, disputes } = JSON.parse(raw ?? "null");
    if (!Array.isArray(reports)) return EMPTY;
    const list = (value: unknown) => (Array.isArray(value) ? value : []);
    return { userId: isDemoUser(userId) ? userId : null, reports: reports.map(readReport), messages: list(messages), dates: list(dates), disputes: list(disputes).filter((item) => item?.raisedOn) };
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
  return { user, messages: state.messages.filter(mine), reports: state.reports.filter(mine), dates: state.dates.filter(mine), disputes: state.disputes.filter(mine) };
}

export const useSession = () => sessionOf(useAppState());

export const signIn = (userId: DemoUserId) => update((current) => ({ ...current, userId }));
export const signOut = () => update((current) => ({ ...current, userId: null }));

/** Unlike crypto.randomUUID, this also works when testing on a phone over plain http. */
export const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => byte.toString(16).padStart(2, "0")).join("");

export const askQuestion = (text: string) =>
  update((current) => (current.userId ? { ...current, messages: [...current.messages, { id: newId(), userId: current.userId, role: "user", text }] } : current));

/** Does nothing if the chat was cleared or moved on while the answer was on the way. */
export const saveAnswer = ({ id, userId }: Message, text: string, buttons: Button[]) =>
  update((current) =>
    current.messages.findLast((message) => message.userId === userId)?.id === id
      ? { ...current, messages: [...current.messages, { id: newId(), userId, role: "assistant", text, buttons }] }
      : current,
  );

export const clearChat = () => update((current) => ({ ...current, messages: current.messages.filter(({ userId }) => userId !== current.userId) }));

/** Keeps the user's answers if the same report arrives again. A newer one has to be checked again. */
function carryOver(current: AppState, userId: DemoUserId, data: CreditReport): Pick<SavedReport, "checked" | "done" | "doneAt"> {
  const previous = latestReport(current.reports.filter((item) => item.userId === userId));
  if (!previous) return {};
  const { checked, done, doneAt } = previous;
  if (previous.data.date === data.date) return { checked, done, doneAt };

  return {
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

export const markChecked = (reportId: string) => changeReport(reportId, () => ({ checked: true }));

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

/** Starts the countdown and returns its ID. Someone with a dispute has checked their report. */
export function addDispute(details: Pick<DisputeDetails, "account" | "raisedOn" | "reference">): string {
  const { userId, reports } = getState();
  if (!userId) throw new Error("Sign in before adding a dispute");
  const dispute: Dispute = { ...details, id: newId(), userId, createdAt: new Date().toISOString() };
  update((current) => ({ ...current, disputes: [dispute, ...current.disputes] }));
  const report = latestReport(reports.filter((item) => item.userId === userId));
  if (report) markChecked(report.id);
  return dispute.id;
}

export const setDisputeResult = (id: string, result: DisputeDetails["result"]) =>
  update((current) => ({ ...current, disputes: current.disputes.map((item) => (item.id === id ? { ...item, result, progressAt: new Date().toISOString() } : item)) }));

export const deleteDispute = (id: string) =>
  update((current) => ({ ...current, disputes: current.disputes.filter((item) => item.id !== id) }));

/** Removes everything saved for the signed-in user. They stay signed in. */
export const deleteMyData = () =>
  update((current) => {
    const others = <T extends { userId: DemoUserId }>(items: T[]) => items.filter((item) => item.userId !== current.userId);
    return { ...current, messages: others(current.messages), reports: others(current.reports), dates: others(current.dates), disputes: others(current.disputes) };
  });
