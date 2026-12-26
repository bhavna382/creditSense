import { ISSUES, type Issue } from "./actions";
import { EMI_LIMITS } from "./emi";
import { nextSteps } from "./next-steps";
import { latestReport } from "./report";
import type { SavedReport, sessionOf } from "./store";

export type Session = NonNullable<ReturnType<typeof sessionOf>>;

/** Everything the chat can offer. `use` tells the AI when a button helps. Without an `href`, it opens a pop-up in the chat. */
export const BUTTONS = {
  fetch: { label: "Fetch my report", href: "/home", use: "Goes to Home, where the user can fetch their credit report. They need it before anything personal can be answered." },
  report: { label: "Open my full report", href: "/home/report", use: "Every account, payment history and enquiry in the report." },
  accounts: { label: "See my loans and cards", href: "/home/accounts", use: "Active loans and cards, with reminders and autopay for each one." },
  refresh: { label: "Refresh my score", href: "/home", use: "Goes to Home, where the user can fetch a newer report after making changes." },
  overdue: { label: "Clear my overdue amount", use: "Shows what is overdue and how to pay it in a UPI app." },
  utilisation: { label: "Lower my card use", use: "Shows how much to pay on each card to use less of the limit." },
  autopay: { label: "Set up autopay", use: "Explains how to set up autopay, so no payment is missed by accident." },
  reminders: { label: "Set payment reminders", use: "Adds a monthly reminder to Google Calendar." },
  dispute: { label: "Raise a dispute", use: "Starts a dispute about a mistake in the report or an account the user doesn't recognise. Give accountId and issue when they are clear." },
  disputes: { label: "See my disputes", href: "/home/disputes", use: "The disputes already started, and how many days are left for a reply." },
  cards: { label: "Find a card", href: "/toolkit/cards", use: "The card finder: a few questions, then cards that fit, with one recommended." },
  emi: { label: "Calculate an EMI", href: "/toolkit/emi", use: "The EMI calculator. Give amount, rate and months when the user mentions them." },
  loans: { label: "Compare loan types", href: "/toolkit/loans", use: "Simple loan types and when each one makes sense." },
  basics: { label: "Read the credit basics", href: "/toolkit/basics", use: "A short guide to what a score is, what helps and what to avoid." },
} satisfies Record<string, { label: string; href?: string; use: string }>;
export type ButtonId = keyof typeof BUTTONS;
export const BUTTON_IDS = Object.keys(BUTTONS) as [ButtonId, ...ButtonId[]];

export type Button = { id: ButtonId; accountId?: string; issue?: Issue; amount?: number; rate?: number; months?: number };
/** What the AI sends back, before we check it. */
export type RawButton = { id: string; accountId?: string; issue?: string; amount?: number; rate?: number; months?: number };
const MAX_BUTTONS = 3;

/** Only buttons that would work for this user now. */
export function availableButtons({ reports, disputes }: Session): ButtonId[] {
  const report = latestReport(reports);
  const { todo, done } = nextSteps(report, disputes);
  const actions = [...todo, ...done].map(({ id }) => id).filter((id) => id !== "dispute");
  return [
    ...(report ? (["report", "accounts", "refresh"] as const) : (["fetch"] as const)),
    ...actions,
    ...(report?.data.accounts.length ? (["dispute"] as const) : []),
    ...(disputes.length ? (["disputes"] as const) : []),
    ...(["cards", "emi", "loans", "basics"] as const),
  ];
}

/** Starter questions that fit what the user has. */
export function suggestQuestions({ reports }: Session): string[] {
  const report = latestReport(reports)?.data;
  if (!report) return ["What is a good credit score?", "What affects my score the most?", "How do I start building credit?", "Does checking my score lower it?"];
  if (report.score === null) return ["Why don't I have a score?", "How do I start building credit?", "Which card is right for a beginner?", "What should I avoid?"];
  return ["What is affecting my score the most?", "Make me a plan to improve my score", "Should I close my old card?", "Is this a good time to apply for a loan?"];
}

/** Drops anything we don't offer, and any detail that doesn't match the user's report or our limits. */
export function cleanButtons(raw: RawButton[], available: ButtonId[], report?: SavedReport): Button[] {
  const inRange = (key: keyof typeof EMI_LIMITS, value?: number) => (value !== undefined && value >= EMI_LIMITS[key].min && value <= EMI_LIMITS[key].max ? { [key]: value } : {});
  const unique = new Map(raw.filter(({ id }) => available.includes(id as ButtonId)).map((button) => [button.id, button]));
  return [...unique.values()].slice(0, MAX_BUTTONS).map(({ id, accountId, issue, amount, rate, months }) => {
    if (id === "dispute") {
      return {
        id,
        ...(report?.data.accounts.some((account) => account.id === accountId) && { accountId }),
        ...(issue && Object.hasOwn(ISSUES, issue) && { issue: issue as Issue }),
      };
    }
    if (id === "emi") return { id, ...inRange("amount", amount), ...inRange("rate", rate), ...inRange("months", months && Math.round(months)) };
    return { id: id as ButtonId };
  });
}

/** Puts each step of a "1. … 2. …" list on its own line. */
export const layOutAnswer = (text: string) => (/\b1\. /.test(text) ? text.replace(/\s+(?=\d\. \S)/g, "\n") : text);

/** Where a button goes, or undefined if it opens a pop-up. */
export function linkOf({ id, amount, rate, months }: Button): string | undefined {
  const { href } = BUTTONS[id] as { href?: string };
  if (id !== "emi") return href;
  const query = new URLSearchParams(Object.entries({ amount, rate, months }).flatMap(([key, value]) => (value === undefined ? [] : [[key, String(value)]])));
  return query.size ? `${href}?${query}` : href;
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Runs in the browser before anything is sent. Rupee amounts have at most nine digits here, so they are kept. */
export function hideIdentity(text: string, names: string[] = []): string {
  const words = [...new Set(names.flatMap((name) => name.split(/\s+/)))].filter((word) => word.length > 2);
  const hidden = text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)*/g, "[hidden]") // Emails and UPI IDs
    .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/gi, "[hidden]") // PAN
    .replace(/(?:\+?91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/g, "[hidden]") // Mobile numbers
    .replace(/\b\d(?:[\s-]?\d){9,}\b/g, "[hidden]"); // Aadhaar, card and account numbers
  return words.length ? hidden.replace(new RegExp(`\\b(${words.map(escape).join("|")})\\b`, "gi"), "[name]") : hidden;
}

const UNITS: Record<string, number> = { lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5, crore: 1e7, crores: 1e7, k: 1e3 };

function numbersIn(text: string) {
  return [...text.matchAll(/(₹\s?|rs\.?\s?)?(\d[\d,]*(?:\.\d+)?)\s?(%|percent|(?:lakhs?|lacs?|crores?|k)\b)?/gi)].map(([shown, currency, digits, unit = ""]) => ({
    shown: shown.trim(),
    value: Number(digits.replace(/,/g, "")) * (UNITS[unit.toLowerCase()] ?? 1),
    matters: Boolean(currency) || Boolean(unit),
  }));
}

/** Amounts, percentages and any number from 100 up that aren't in the text the AI was given. */
export function unknownNumbers(answer: string, given: string): string[] {
  const known = new Set(numbersIn(given).map(({ value }) => value));
  return numbersIn(answer).filter(({ value, matters }) => (matters || value >= 100) && !known.has(value)).map(({ shown }) => shown);
}
