import { describe, isOpen, LIMITS, payToReachTarget } from "./analysis";
import { isDisputed, track, type DisputeDetails } from "./disputes";
import { formatPercent, formatRupees, plural } from "./format";
import type { Account, CreditReport } from "./report";

export type ActionId = "dispute" | "overdue" | "utilisation" | "autopay" | "reminders";
type Step = { title: string; points: string[] };
export type Action = {
  id: ActionId;
  title: string;
  value?: string;
  detail: string;
  cta: string;
  accounts: { id: string; name: string; note?: string; emi?: number | null }[];
  steps: Step[];
};

/** These only tell the user what is hurting their score. Marking one as done means they have seen it, not that they paid. */
export const isInfo = (id: string) => id === "overdue" || id === "utilisation";

export const autopayKey = (name: string) => `autopay:${name}`;
/** What gets saved when an action is done. Autopay is saved per account, because each one is set up separately. */
export const doneKeys = ({ id, accounts }: Action): string[] => (id === "autopay" ? accounts.map(({ name }) => autopayKey(name)) : [id]);
export const isMarkedDone = (action: Action, done: string[] = []) => done.includes(action.id) || doneKeys(action).every((key) => done.includes(key));
/** These don't depend on what a report says, so they stay done when a newer one arrives. */
export const isHabit = (key: string) => key === "reminders" || key.startsWith("autopay");

export const nameOf = (account: Account) => `${describe(account)} (${account.numberEnding})`;
const total = (amounts: number[]) => formatRupees(amounts.reduce((sum, amount) => sum + amount, 0));

/** Only for disputes with no answer after 30 days. Until then there is nothing for the user to do. */
const lateDisputeAction = (count: number): Action => ({
  id: "dispute",
  title: "Follow up on your late dispute",
  value: plural(count, "dispute"),
  detail: "It has passed the 30-day limit. See who to contact next, and ask about compensation.",
  cta: "See what to do",
  accounts: [],
  steps: [],
});

/** R3 */
const overdueInfo = (accounts: Account[]): Action => ({
  id: "overdue",
  title: "You have an overdue payment",
  value: total(accounts.map(({ overdue }) => overdue)),
  detail: "This is hurting your score, and clearing it can help.",
  cta: "See details",
  accounts: accounts.map((account) => ({ id: account.id, name: nameOf(account), note: `${formatRupees(account.overdue)} overdue` })),
  steps: [],
});

/** R1 */
const utilisationInfo = (cards: Account[]): Action => ({
  id: "utilisation",
  title: "Your card use is high",
  detail: `This is hurting your score, and bringing it down can help. A common guideline is to stay below ${LIMITS.utilisationGood}% of the limit.`,
  cta: "See details",
  accounts: cards.map((card) => ({ id: card.id, name: nameOf(card), note: `${formatPercent((card.balance * 100) / card.creditLimit!)} used` })),
  steps: [],
});

/** The same for every lender, because we can't keep up with each one's menus: R19, R41. */
export const autopaySteps = (hasLoan: boolean, hasCard: boolean): Step[] => [
  {
    title: "Check if it's already on",
    points: [
      ...(hasLoan ? ["Loan: look at your bank statement. If your lender took the last EMI by itself, it's already on."] : []),
      ...(hasCard ? ["Card: look for autopay in the card's app. A bill you paid yourself doesn't count."] : []),
    ],
  },
  {
    title: "Find it in your lender's official app or website",
    points: [
      `Look under ${hasCard ? "Cards, " : ""}${hasLoan ? "Loans, " : ""}Payments or Services. It may be called Autopay, Auto debit, NACH, e-mandate or Standing instruction.`,
      `Can't find it? Call the number on ${hasCard ? "your card or " : ""}the lender's website and say: "Please help me register auto debit for my account."`,
    ],
  },
  {
    title: "Set it up",
    points: [
      ...(hasCard ? ["For a card, choose the total amount due. Paying only the minimum still costs you interest."] : []),
      "Choose the bank account you keep money in. Some lenders only accept certain accounts.",
      "Approve it yourself. Never share an OTP or PIN with anyone.",
    ],
  },
  {
    title: "Make sure it's working",
    points: [
      "It can take days to start. Pay the next bill yourself until it shows as active.",
      "Keep enough money in the account from the day before the due date. An autopay that fails can still count as a missed payment.",
    ],
  },
];

export function autopayAction(accounts: Account[]): Action {
  const [hasLoan, hasCard] = [accounts.some(({ isCard }) => !isCard), accounts.some(({ isCard }) => isCard)];
  return {
    id: "autopay",
    title: "Set up autopay",
    detail: "Payments go out by themselves, so you don't miss one by accident.",
    cta: "See how to set it up",
    accounts: accounts.map((account) => ({ id: account.id, name: nameOf(account) })),
    steps: autopaySteps(hasLoan, hasCard),
  };
}

export const reminderAction = (accounts: Account[]): Action => ({
  id: "reminders",
  title: "Get payment reminders",
  detail: "Add a monthly reminder to Google Calendar, a few days before each due date.",
  cta: "Add a reminder",
  accounts: accounts.map((account) => ({ id: account.id, name: nameOf(account), emi: account.emi })),
  steps: [],
});

/** The one list of actions for both Chat and Home, most urgent first. Never mentions money owed on an account the user disputed. */
export function getActions({ accounts, date }: CreditReport, disputes: DisputeDetails[], today: string): Action[] {
  const late = disputes.filter((dispute) => track(dispute, today).state === "late").length;
  const trusted = accounts.filter((account) => !isDisputed(nameOf(account), date, disputes));
  const open = trusted.filter(isOpen);

  const overdue = trusted.filter((account) => account.overdue > 0);
  const highCards = trusted
    .filter((account) => account.isCard && isOpen(account) && account.creditLimit && payToReachTarget(account.balance, account.creditLimit) > 0)
    .sort((a, b) => b.balance / b.creditLimit! - a.balance / a.creditLimit!);

  return [
    ...(late ? [lateDisputeAction(late)] : []),
    ...(overdue.length ? [overdueInfo(overdue)] : []),
    ...(highCards.length ? [utilisationInfo(highCards)] : []),
    ...(open.length ? [autopayAction(open), reminderAction(open)] : []),
  ];
}
