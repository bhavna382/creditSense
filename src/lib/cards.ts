import { getActions } from "./actions";
import { LIMITS, monthsBetween } from "./analysis";
import type { DisputeDetails } from "./disputes";
import { formatRupees, plural } from "./format";
import type { SavedReport } from "./store";

/** The month we last read these pages. */
export const CARDS_CHECKED = "December 2026";

export type Card = {
  id: string;
  name: string;
  /** Smallest fixed deposit. Missing means the card needs no deposit. */
  deposit?: number;
  /** Smallest monthly income. null means the bank doesn't publish one. */
  income?: number | null;
  /** Ages the bank accepts. Missing means it doesn't publish one, so we don't rule anyone out by it. */
  age?: { min: number; max?: number };
  /** Set when the bank asks for a salary or a business income. */
  needsWork?: boolean;
  /** Fees over the first three years without tax, before any waiver. Only used for ranking. */
  threeYearFees: number;
  fee: string;
  /** Everything else the bank asks for, including things the form doesn't ask. */
  needs: string;
  inviteOnly?: boolean;
  url: string;
};

/** Read on each bank's own page: C1 to C11 in my research notes. */
export const CARDS: Card[] = [
  {
    id: "idfc-wow",
    name: "IDFC FIRST WOW!",
    deposit: 20000,
    threeYearFees: 0,
    fee: "No joining or yearly fee",
    age: { min: 18 },
    needs: "Age 18 or over. The deposit must be in your name only. No income proof.",
    url: "https://www.idfcfirst.bank.in/credit-card/credit-card-against-fixed-deposits",
  },
  {
    id: "kotak-dream",
    name: "Kotak811 Dream Different",
    deposit: 10000,
    threeYearFees: 500,
    fee: "Joining fee ₹500, sometimes waived. No yearly fee",
    needs: "The deposit must be for at least 181 days. No income proof or CIBIL score.",
    url: "https://www.kotak811.bank.in/credit-cards/811-dream-different-credit-card-against-fd",
  },
  {
    id: "sbi-unnati",
    name: "SBI Card Unnati",
    deposit: 25000,
    threeYearFees: 0,
    fee: "Free for 4 years, then ₹499 a year plus tax",
    needs: "The deposit must be with SBI.",
    url: "https://www.sbicard.com/en/personal/credit-cards/sbi-card-unnati.html",
  },
  {
    id: "icici-platinum",
    name: "ICICI Bank Instant Platinum",
    deposit: 50000,
    threeYearFees: 0,
    fee: "No joining or renewal fee",
    needs: "The deposit must be with ICICI Bank, for at least 180 days, and renew by itself.",
    url: "https://www.icici.bank.in/personal-banking/cards/credit-card/credit-card-against-fixed-deposit",
  },
  {
    id: "hdfc-pixel-go",
    name: "HDFC Bank PIXEL Go",
    deposit: 15000,
    threeYearFees: 750,
    fee: "₹250 a year plus tax. The first year is free if you spend ₹10,000 in 90 days, and later years if you spend ₹50,000 in the year before",
    needs: "The deposit must be a new one with HDFC Bank, for at least 1 year. You can't already have an HDFC Bank credit card. Apply in the PayZapp app. HDFC's pages give the lowest age as 18 or 21. No income proof or credit score.",
    url: "https://www.hdfc.bank.in/credit-cards/pixel-go-credit-card",
  },
  {
    id: "suryoday-platinum",
    name: "Suryoday RuPay Platinum",
    deposit: 1000,
    threeYearFees: 0,
    fee: "The bank calls it lifetime free, with conditions",
    age: { min: 18, max: 79 },
    needs: "Age 18 to 79. The deposit must be with Suryoday Small Finance Bank. A small deposit gives a small limit. No income proof.",
    url: "https://suryoday.bank.in/personal/cards/credit-cards/secured-ssfb-rupay-platinum/",
  },
  {
    id: "utkarsh-supercard",
    name: "Utkarsh superCard",
    deposit: 100,
    threeYearFees: 0,
    fee: "No joining or yearly fee. A physical card costs ₹249 plus tax",
    age: { min: 18 },
    needs: "Age 18 or over, living in India. Apply in the super.money app. A small deposit gives a small limit.",
    url: "https://www.utkarsh.bank.in/personal/cards/credit-card/supercard",
  },
  {
    id: "idfc-millennia",
    name: "IDFC FIRST Millennia",
    income: 25000,
    threeYearFees: 0,
    fee: "No joining or yearly fee",
    needs: "Income of ₹3 lakh or more a year.",
    url: "https://www.idfcfirst.bank.in/credit-card/millennia",
  },
  {
    id: "icici-platinum-chip",
    name: "ICICI Bank Platinum Chip",
    income: 20000,
    threeYearFees: 0,
    fee: "No joining or yearly fee",
    age: { min: 21, max: 65 },
    needsWork: true,
    needs: "Age 21 to 65. Salaried or self-employed, with an income of ₹20,000 or more a month.",
    url: "https://www.icici.bank.in/personal-banking/cards/credit-card/platinum-chip-credit-card",
  },
  {
    id: "icici-amazon",
    name: "Amazon Pay ICICI Bank",
    income: 30000,
    threeYearFees: 0,
    fee: "No joining or yearly fee",
    age: { min: 18 },
    needs: "Age 18 or over, with an income of ₹30,000 or more a month. By invitation only.",
    inviteOnly: true,
    url: "https://www.icici.bank.in/personal-banking/cards/credit-card/amazon-pay-credit-card",
  },
  {
    id: "sbi-simplysave",
    name: "SimplySAVE SBI Card",
    income: null,
    threeYearFees: 1497,
    fee: "₹499 a year plus tax. The renewal fee is returned if you spend ₹1 lakh in the year",
    needs: "You need an income. SBI Card doesn't publish the minimum.",
    url: "https://www.sbicard.com/en/personal/credit-cards/simplysave-sbi-card.html",
  },
];

export const WORK = ["Salaried", "Self-employed", "Student", "Not working now"] as const;
/** `score` is null when there is none yet. `age` and the amounts are the lowest of the range the user picked. */
export type Answers = { score: number | null | "unsure"; age: number; income: number; work: (typeof WORK)[number]; deposit: number };

const ADULT = 18;

/** P14: a card without a deposit is suggested only in the top score band. */
const GOOD_SCORE = 750;

/** P15: when applying now could do more harm than good. Ignores accounts the user disputed. */
export function reasonsToWait(report: SavedReport | undefined, disputes: DisputeDetails[], today: string): string[] {
  if (!report) return [];
  const { data } = report;
  const enquiries = data.enquiries.filter(({ date }) => monthsBetween(date, data.date) < LIMITS.enquiryMonths).length;
  return [
    ...(getActions(data, disputes, today).some(({ id }) => id === "overdue") ? ["You have an overdue payment. Clear it first, because lenders look at this closely."] : []),
    ...(enquiries >= LIMITS.watchEnquiries ? [`Lenders checked your report ${plural(enquiries, "time")} in the ${LIMITS.enquiryMonths} months before it was made. Another application adds one more.`] : []),
  ];
}

/**
 * Cards that no answer rules out, best first. The bank still decides.
 * A condition we don't ask about never hides a card. It is written in the card's `needs` instead.
 */
export function findCards({ score, age, income, work, deposit }: Answers): Card[] {
  if (age < ADULT) return [];
  const scoreAllows = score === "unsure" || (score !== null && score >= GOOD_SCORE);
  const works = work === "Salaried" || work === "Self-employed";
  const fits = (card: Card) =>
    age >= (card.age?.min ?? ADULT) &&
    age <= (card.age?.max ?? Infinity) &&
    (card.deposit ? deposit >= card.deposit : scoreAllows && income > 0 && income >= (card.income ?? 0) && (works || !card.needsWork));

  // P16. Invitations can't be planned for, so those come last. A deposit comes first unless the user knows their score is good.
  // Then the largest deposit, because a tiny one gives a tiny limit that is easy to overuse. Then the lowest fees.
  const depositLast = typeof score === "number" && score >= GOOD_SCORE;
  const rank = (card: Card) => [Number(card.inviteOnly ?? false), Number(Boolean(card.deposit) === depositLast), -(card.deposit ?? 0), card.threeYearFees];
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
    const start = score === "unsure" ? "You weren't sure of your score. Cards without a deposit usually need a good one." : `Your score is ${GOOD_SCORE} or higher, so you may not need to lock money in a deposit.`;
    return `${start} ${income ? "You meet the income the bank asks for." : "The bank doesn't publish a minimum income."}${fee}`;
  }
  const why =
    score === null ? "You don't have a score yet" : score === "unsure" ? "You weren't sure of your score" : score < GOOD_SCORE ? `Your score is below ${GOOD_SCORE}` : "You told us you can keep a deposit";
  return `${why}. The bank holds your deposit of ${formatRupees(deposit)} or more as security, so it relies less on your credit history.${fee}`;
}
