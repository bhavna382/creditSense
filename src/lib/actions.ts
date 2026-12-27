import { describe, isOpen, LIMITS, payToReachTarget } from "./analysis";
import { isDisputed, track, type DisputeDetails } from "./disputes";
import { formatRupees, joinWords, plural } from "./format";
import type { Account, CreditReport } from "./report";

export type ActionId = "dispute" | "overdue" | "utilisation" | "autopay" | "reminders";
export type Action = {
  id: ActionId;
  title: string;
  value?: string;
  detail: string;
  cta: string;
  accounts: { id: string; name: string; note?: string; emi?: number | null }[];
  steps: string[];
};

/** What gets saved when an action is done. Autopay is saved per account, because each one is set up separately. */
export const doneKeys = ({ id, accounts }: Action): string[] => (id === "autopay" ? accounts.map(({ name }) => `autopay:${name}`) : [id]);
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

/** Paying in a UPI app: R18. */
function overdueAction(accounts: Account[]): Action {
  const kinds = [accounts.some(({ isCard }) => !isCard) && "loan repayment", accounts.some(({ isCard }) => isCard) && "credit card bill"].filter(Boolean) as string[];
  return {
    id: "overdue",
    title: "Clear your overdue amount",
    value: total(accounts.map(({ overdue }) => overdue)),
    detail: `Overdue on ${accounts.length === 1 ? `your ${describe(accounts[0])}` : plural(accounts.length, "account")}. Pay this before anything else.`,
    cta: "See how to pay",
    accounts: accounts.map((account) => ({ id: account.id, name: nameOf(account), note: formatRupees(account.overdue) })),
    steps: [
      `Open the UPI app you already use and find bill payments. Choose ${kinds.join(" or ")}.`,
      "Choose your lender and enter the details it asks for. If it isn't listed, use the lender's own app or website.",
      "Check the amount before you pay. It can differ from this report, because charges or payments may have been added since.",
      "Keep the receipt. Never pay to a UPI ID that someone sends you in a message.",
    ],
  };
}

/** R1 for the target, R20 for paying before the statement date. */
function utilisationAction(cards: Account[]): Action {
  const pay = (card: Account) => payToReachTarget(card.balance, card.creditLimit!);
  return {
    id: "utilisation",
    title: "Lower your card use",
    value: total(cards.map(pay)),
    detail: `Pay this much to bring ${cards.length === 1 ? `your ${describe(cards[0])}` : joinWords(cards.map(describe))} down to ${LIMITS.utilisationGood}% of the limit.`,
    cta: "See the plan",
    accounts: cards.map((card) => ({ id: card.id, name: nameOf(card), note: `Pay ${formatRupees(pay(card))}` })),
    steps: [
      "Pay what you can afford. Every bit brings your use down, so it doesn't have to be all at once.",
      "Try to pay before your statement date. A lower balance may then be reported, though lenders report on different days.",
      "Always pay at least the bill by its due date, and avoid new spending on these cards for now.",
    ],
  };
}

/** R19 */
export function autopayAction(accounts: Account[]): Action {
  const [hasLoan, hasCard] = [accounts.some(({ isCard }) => !isCard), accounts.some(({ isCard }) => isCard)];
  return {
    id: "autopay",
    title: "Set up autopay",
    detail: "Payments go out by themselves, so you don't miss one by accident.",
    cta: "See how to set it up",
    accounts: accounts.map((account) => ({ id: account.id, name: nameOf(account) })),
    steps: [
      ...(hasLoan ? ["For loans, first check whether your lender already collects the EMI by itself."] : []),
      "Open your lender's app, or your UPI app, and look for autopay.",
      ...(hasCard ? ["For cards, choose the total amount due. Paying only the minimum still costs you interest."] : []),
      "Keep enough money in the account before each due date. An autopay that fails can still count as a missed payment.",
    ],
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

/** The one list of actions for both Chat and Home, most urgent first. Never asks for money on an account the user disputed. */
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
    ...(overdue.length ? [overdueAction(overdue)] : []),
    ...(highCards.length ? [utilisationAction(highCards)] : []),
    ...(open.length ? [autopayAction(open), reminderAction(open)] : []),
  ];
}
