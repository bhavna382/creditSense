import { getActions } from "./actions";
import { LIMITS, monthsBetween } from "./analysis";
import { formatRupees, plural } from "./format";
import type { SavedReport } from "./store";

export const CARDS_CHECKED = "2026-12-26";

export type Card = {
  id: string;
  name: string;
  /** Smallest fixed deposit. Missing means the card needs no deposit. */
  deposit?: number;
  /** Smallest monthly income. null means the bank doesn't publish one. */
  income?: number | null;
  /** Fees over the first three years without tax, before any waiver. Only used for ranking. */
  threeYearFees: number;
  fee: string;
  who: string;
  inviteOnly?: boolean;
  url: string;
};

/** Read on each bank's own page: C1 to C7 in my research notes. */
export const CARDS: Card[] = [
  {
    id: "idfc-wow",
    name: "IDFC FIRST WOW!",
    deposit: 20000,
    threeYearFees: 0,
    fee: "No joining or yearly fee",
    who: "Age 18 or over, with a fixed deposit in your name only. No income proof.",
    url: "https://www.idfcfirst.bank.in/credit-card/credit-card-against-fixed-deposits",
  },
  {
    id: "kotak-dream",
    name: "Kotak811 Dream Different",
    deposit: 10000,
    threeYearFees: 500,
    fee: "Joining fee ₹500, sometimes waived. No yearly fee",
    who: "Fixed deposit of at least 181 days. No income proof or CIBIL score.",
    url: "https://www.kotak811.bank.in/credit-cards/811-dream-different-credit-card-against-fd",
  },
  {
    id: "sbi-unnati",
    name: "SBI Card Unnati",
    deposit: 25000,
    threeYearFees: 0,
    fee: "Free for 4 years, then ₹499 a year plus tax",
    who: "Fixed deposit with SBI. Check the other conditions with the bank.",
    url: "https://www.sbicard.com/en/personal/credit-cards/sbi-card-unnati.html",
  },
  {
    id: "icici-platinum",
    name: "ICICI Bank Instant Platinum",
    deposit: 50000,
    threeYearFees: 0,
    fee: "No joining or renewal fee",
    who: "Fixed deposit of at least 180 days that renews by itself. Check the other conditions with the bank.",
    url: "https://www.icici.bank.in/personal-banking/cards/credit-card/credit-card-against-fixed-deposit",
  },
  {
    id: "idfc-millennia",
    name: "IDFC FIRST Millennia",
    income: 25000,
    threeYearFees: 0,
    fee: "No joining or yearly fee",
    who: "Income of ₹3 lakh or more a year.",
    url: "https://www.idfcfirst.bank.in/credit-card/millennia",
  },
  {
    id: "icici-amazon",
    name: "Amazon Pay ICICI Bank",
    income: 30000,
    threeYearFees: 0,
    fee: "No joining or yearly fee",
    who: "Age 18 or over, with an income of ₹30,000 or more a month. By invitation only.",
    inviteOnly: true,
    url: "https://www.icici.bank.in/personal-banking/cards/credit-card/amazon-pay-credit-card",
  },
  {
    id: "sbi-simplysave",
    name: "SimplySAVE SBI Card",
    income: null,
    threeYearFees: 1497,
    fee: "₹499 a year plus tax. The renewal fee is returned if you spend ₹1 lakh in the year",
    who: "The bank doesn't publish a minimum income. Check with it first.",
    url: "https://www.sbicard.com/en/personal/credit-cards/simplysave-sbi-card.html",
  },
];

export const WORK = ["Salaried", "Self-employed", "Student", "Not working now"] as const;
export type Answers = { score: number | null; income: number; work: (typeof WORK)[number]; deposit: number };

/** P14: a card without a deposit is suggested only in the top score band. */
const GOOD_SCORE = 750;

/** P15: when applying now could do more harm than good. Ignores accounts the user says aren't theirs. */
export function reasonsToWait(report?: SavedReport): string[] {
  if (!report) return [];
  const { data, flags } = report;
  const enquiries = data.enquiries.filter(({ date }) => monthsBetween(date, data.date) < LIMITS.enquiryMonths).length;
  return [
    ...(getActions(data, flags).some(({ id }) => id === "overdue") ? ["You have an overdue payment. Clear it first, because lenders look at this closely."] : []),
    ...(enquiries >= LIMITS.watchEnquiries ? [`Lenders checked your report ${plural(enquiries, "time")} in the ${LIMITS.enquiryMonths} months before it was made. Another application adds one more.`] : []),
  ];
}

/** Cards the user could get on the published terms, best first. The bank still decides. */
export function findCards({ score, income, work, deposit }: Answers): Card[] {
  const goodScore = score !== null && score >= GOOD_SCORE;
  const earns = income > 0 && (work === "Salaried" || work === "Self-employed");
  const fits = (card: Card) => (card.deposit ? deposit >= card.deposit : goodScore && earns && income >= (card.income ?? 0));
  // Invitations can't be planned for, so those come last. Then cards without a deposit, lower fees, and smaller deposits.
  const rank = (card: Card) => [Number(card.inviteOnly ?? false), Number(Boolean(card.deposit)), card.threeYearFees, card.deposit ?? 0];
  return CARDS.filter(fits).sort((a, b) => {
    const [first, second] = [rank(a), rank(b)];
    const index = first.findIndex((value, position) => value !== second[position]);
    return index < 0 ? 0 : first[index] - second[index];
  });
}

/** Names the range, not the number, because users without a report pick a range. */
export function explainCard({ deposit, income, threeYearFees }: Card, { score }: Answers): string {
  const fee = threeYearFees === 0 ? " It has no yearly fee for at least the first three years." : "";
  if (!deposit) {
    const terms = income ? "You also meet the income the bank asks for." : "The bank doesn't publish a minimum income, so check with it first.";
    return `Your score is ${GOOD_SCORE} or higher, so you may not need to lock money in a deposit. ${terms}${fee}`;
  }
  const why = score === null ? "You may not have a score yet" : score < GOOD_SCORE ? `Your score is below ${GOOD_SCORE}` : "You told us you can keep a deposit";
  return `${why}. The bank holds your ${formatRupees(deposit)} deposit as security, so it relies less on your credit history.${fee}`;
}
