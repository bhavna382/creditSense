import { formatDate, formatLender, formatMonth, formatPercent, formatRupees, joinWords, plural } from "./format";
import type { Account, CreditReport } from "./report";

export type Level = "Fix" | "Watch" | "Good" | "Not applicable";
export type PaymentMark = { status: "on time" | "standard" | "late" | "unclear" | "not reported"; text: string };
export type Cell = string | { percent: number } | PaymentMark;
export type Table = { columns: { label: string; right?: boolean; /** Holds payment marks, so it is narrow and centred. */ marks?: boolean }[]; rows: Cell[][]; total?: Cell[] };
export type Finding = {
  factor: string;
  /** Missing when the section is only for information. */
  level?: Level;
  stats: { value: string; label: string }[];
  lines: string[];
  /** The line that says what to do. It is also in `lines`, and the report shows it on its own. */
  advice?: string;
  table?: Table;
};
export type Analysis = { summary: string; findings: Finding[] };

/** Ranges from the sample CIBIL report. CIBIL doesn't publish official bands: P8. */
export const SCORE_BANDS = [
  { name: "Poor", from: 300, to: 549 },
  { name: "Fair", from: 550, to: 649 },
  { name: "Good", from: 650, to: 749 },
  { name: "Excellent", from: 750, to: 900 },
] as const;
export const bandOf = (score: number) => SCORE_BANDS.find(({ to }) => score <= to)!;

/** Our own limits, except the 30% guideline. See R1 and P3 to P7 in my research notes. */
export const LIMITS = {
  utilisationGood: 30,
  utilisationFix: 50,
  recentLateMonths: 12,
  seriousLateDays: 90,
  goodAgeMonths: 36,
  enquiryMonths: 6,
  watchEnquiries: 3,
};

const ORDER: Level[] = ["Fix", "Watch", "Good", "Not applicable"];
const SERIOUS_CODES = ["SUB", "DBT", "LSS"];

const sum = (values: (number | null)[]) => values.reduce<number>((total, value) => total + (value ?? 0), 0);
export const describe = (account: Account) => `${formatLender(account.lender)} ${account.type.toLowerCase()}`;
export const isOpen = (account: Account) => account.status === "Active";
/** Zero or less means the target is already met. */
export const payToReachTarget = (used: number, limit: number) => used - Math.floor((limit * LIMITS.utilisationGood) / 100);
const rupeesOrDash = (amount: number | null) => (amount ? formatRupees(amount) : "–");
const notApplicable = (factor: string, ...lines: string[]): Finding => ({ factor, level: "Not applicable", stats: [], lines });

/** Whole months from one date to a later one. */
export function monthsBetween(from: string, to: string): number {
  const [y1, m1, d1] = from.split("-").map(Number);
  const [y2, m2, d2] = to.split("-").map(Number);
  return (y2 - y1) * 12 + m2 - m1 - (d2 < d1 ? 1 : 0);
}

function formatAge(months: number): string {
  const years = Math.floor(months / 12);
  const parts = [years && plural(years, "year"), months % 12 && plural(months % 12, "month")].filter(Boolean) as string[];
  return joinWords(parts) || "less than a month";
}

const isNumber = (code: string) => /^\d{3}$/.test(code);
const isSerious = (code: string) => SERIOUS_CODES.includes(code) || (isNumber(code) && Number(code) >= LIMITS.seriousLateDays);
export const isLate = (code: string) => code === "SMA" || isSerious(code) || (isNumber(code) && Number(code) > 0);

export function toMark(code = "XXX"): PaymentMark {
  if (isLate(code)) return { status: "late", text: isNumber(code) ? String(Number(code)) : code };
  if (code === "000") return { status: "on time", text: "✓" };
  if (code === "STD") return { status: "standard", text: code };
  return code === "XXX" ? { status: "not reported", text: "–" } : { status: "unclear", text: code };
}

/** One row per account, one column per month, for the same months that count as recent. */
function paymentTable(accounts: Account[], reportMonth: string): Table {
  const [year, month] = reportMonth.split("-").map(Number);
  const months = Array.from({ length: LIMITS.recentLateMonths }, (_, index) =>
    new Date(Date.UTC(year, month - LIMITS.recentLateMonths + index)).toISOString().slice(0, 7),
  );
  const shown = accounts.filter((account) => account.overdue > 0 || account.history.some((item) => months.includes(item.month)));
  return {
    columns: [{ label: "Account" }, ...months.map((item) => ({ label: formatMonth(item).slice(0, 3), marks: true })), { label: "Overdue now", right: true }],
    rows: shown.map((account) => [
      describe(account),
      ...months.map((item) => toMark(account.history.find((entry) => entry.month === item)?.code)),
      rupeesOrDash(account.overdue),
    ]),
  };
}

/** Late payments: R3, R16. */
function checkPayments({ accounts, date }: CreditReport): Finding {
  const months = accounts.flatMap((account) => account.history.map((item) => ({ ...item, account })));
  if (months.length === 0) return notApplicable("Payment history", "There are no payments on this report yet.");

  const late = months.filter(({ code }) => isLate(code));
  const recent = late.filter(({ month }) => monthsBetween(`${month}-01`, `${date.slice(0, 7)}-01`) < LIMITS.recentLateMonths);
  const missing = months.filter(({ code }) => code === "XXX").length;
  const standard = months.filter(({ code }) => code === "STD").length;
  const unclear = months.filter(({ code }) => toMark(code).status === "unclear").length;
  const overdue = accounts.filter((account) => account.overdue > 0);
  const unpaid = accounts.filter((account) => account.writtenOff || account.settled);

  const lines = [
    ...overdue.map((account) => `${formatRupees(account.overdue)} is overdue now on your ${describe(account)}.`),
    ...unpaid.map((account) => `Your ${describe(account)} is marked as written off or settled, which lenders take seriously.`),
  ];
  if (recent.length > 0) {
    const names = [...new Set(recent.map(({ month }) => month))].sort().reverse().map(formatMonth);
    lines.push(`You have ${plural(recent.length, "late payment")} in the last ${LIMITS.recentLateMonths} months: ${joinWords(names)}.`);
  } else if (late.length > 0) {
    const newest = late.map(({ month }) => month).sort().at(-1)!;
    lines.push(`You had ${late.length === 1 ? "one late payment, in" : `${late.length} late payments, most recently in`} ${formatMonth(newest)}. There have been none in the last ${LIMITS.recentLateMonths} months.`);
  } else {
    lines.push("No late payments are reported.");
  }
  if (late.some(({ code }) => isSerious(code))) lines.push(`At least one payment was ${LIMITS.seriousLateDays} or more days late.`);

  const needsFix = overdue.length > 0 || unpaid.length > 0 || recent.length > 0 || late.some(({ code }) => isSerious(code));
  const advice = needsFix ? "Clear anything overdue first, then keep every payment on time." : "Paying on time every month is what keeps this healthy.";
  if (needsFix) lines.push("Late and missed payments can lower your score.");
  lines.push(advice);

  if (missing) lines.push(`Lenders didn't report ${plural(missing, "month")}, so we can't say whether ${missing === 1 ? "it was" : "they were"} on time.`);
  if (standard) lines.push(`${plural(standard, "month")} ${standard === 1 ? "is" : "are"} marked STD (Standard). This is a good status. It means the payment was made within 90 days.`);
  if (unclear) lines.push(`${plural(unclear, "month")} ${unclear === 1 ? "has" : "have"} a code we don't recognise, so we haven't counted ${unclear === 1 ? "it" : "them"} as late or on time.`);

  return {
    factor: "Payment history",
    level: needsFix ? "Fix" : late.length > 0 ? "Watch" : "Good",
    stats: [
      { value: formatRupees(sum(overdue.map((account) => account.overdue))), label: "overdue now" },
      { value: String(recent.length), label: `late in the last ${LIMITS.recentLateMonths} months` },
    ],
    lines,
    advice,
    table: paymentTable(accounts, date.slice(0, 7)),
  };
}

/** Card use compared with card limits: R1, R3. */
function checkUtilisation({ accounts }: CreditReport): Finding {
  const factor = "Credit utilisation";
  const openCards = accounts.filter((account) => account.isCard && isOpen(account));
  const cards = openCards
    .filter((card) => card.creditLimit)
    .map((card) => ({ card, limit: card.creditLimit!, percent: (card.balance * 100) / card.creditLimit! }))
    .sort((a, b) => b.percent - a.percent);
  const noLimit = openCards.length - cards.length;
  const noLimitLine = noLimit ? [`We left out ${plural(noLimit, "card")} because the lender didn't report a limit.`] : [];

  if (cards.length === 0) {
    return notApplicable(factor, noLimitLine[0] ?? "You don't have an open credit card, so there is nothing to measure here.");
  }

  const balance = sum(cards.map(({ card }) => card.balance));
  const limit = sum(cards.map((item) => item.limit));
  const percent = (balance * 100) / limit;
  const [highest] = cards;
  const oneHighCard = highest.percent > LIMITS.utilisationFix;
  const level = percent > LIMITS.utilisationFix ? "Fix" : percent > LIMITS.utilisationGood || oneHighCard ? "Watch" : "Good";

  const used = `You're using ${formatRupees(balance)} of your ${formatRupees(limit)} total limit, which is ${formatPercent(percent)}.`;
  const lines = [cards.length > 1 ? `${used} Your ${describe(highest.card)} is the highest, at ${formatPercent(highest.percent)}.` : used];
  let advice: string | undefined;
  const guideline = `A common guideline is to stay below ${LIMITS.utilisationGood}%`;

  if (level === "Good") {
    lines.push(`${guideline}, and you do. Keep it that way.`);
  } else {
    const overall = percent > LIMITS.utilisationGood;
    const target = Math.floor(((overall ? limit : highest.limit) * LIMITS.utilisationGood) / 100);
    const toPay = (overall ? balance : highest.card.balance) - target;
    advice = `${guideline}, which is ${formatRupees(target)} ${overall ? "for you" : "on that card"}. Paying ${formatRupees(toPay)} would get you there.`;
    lines.push("High use can make lenders think you depend heavily on credit.", advice);
  }

  const payCell = (used: number, max: number) => (payToReachTarget(used, max) > 0 ? `Pay ${formatRupees(payToReachTarget(used, max))}` : "Already there");
  return {
    factor,
    level,
    stats: [
      { value: formatPercent(percent), label: "of your card limits used" },
      ...(percent > LIMITS.utilisationGood ? [{ value: formatRupees(payToReachTarget(balance, limit)), label: `to pay to reach ${LIMITS.utilisationGood}%` }] : []),
    ],
    lines: [...lines, ...noLimitLine],
    advice,
    table: {
      columns: [{ label: "Card" }, { label: "Used", right: true }, { label: "Limit", right: true }, { label: "Usage" }, { label: `To reach ${LIMITS.utilisationGood}%`, right: true }],
      rows: cards.map((item) => [describe(item.card), formatRupees(item.card.balance), formatRupees(item.limit), { percent: item.percent }, payCell(item.card.balance, item.limit)]),
      total: cards.length > 1 ? ["All cards", formatRupees(balance), formatRupees(limit), { percent }, payCell(balance, limit)] : undefined,
    },
  };
}

/** Length of credit history: R3, R5. */
function checkAge({ accounts, date }: CreditReport): Finding {
  const factor = "Age of credit";
  const byAge = accounts.toSorted((a, b) => a.opened.localeCompare(b.opened));
  if (byAge.length === 0) return notApplicable(factor, "There are no accounts on this report yet.");

  const [oldest] = byAge;
  const months = monthsBetween(oldest.opened, date);
  const good = months >= LIMITS.goodAgeMonths;
  const oldestCard = byAge.find((account) => account.isCard && isOpen(account));
  const advice = oldestCard && `Try to keep your ${describe(oldestCard)} open. Closing an old card can shorten your history and raise your utilisation.`;
  return {
    factor,
    level: good ? "Good" : "Watch",
    stats: [{ value: formatAge(months), label: "since your first account" }],
    lines: [
      `Your oldest account is your ${describe(oldest)}${isOpen(oldest) ? "" : ", now closed"}.`,
      good ? "A longer history helps lenders see that you can manage credit over time." : "This is still a short history. It improves by itself as your accounts get older.",
      ...(advice ? [advice] : []),
    ],
    advice,
    table: {
      columns: [{ label: "Account" }, { label: "Opened", right: true }, { label: "Age", right: true }, { label: "Status", right: true }],
      rows: byAge.map((account) => [describe(account), formatDate(account.opened), formatAge(monthsBetween(account.opened, date)), isOpen(account) ? "Open" : "Closed"]),
    },
  };
}

/** Recent applications for credit: R4. */
function checkEnquiries({ enquiries, date }: CreditReport): Finding {
  const recent = enquiries.filter((enquiry) => monthsBetween(enquiry.date, date) < LIMITS.enquiryMonths);
  const many = recent.length >= LIMITS.watchEnquiries;
  const advice = many ? "Try not to apply for new credit for a few months." : "Apply only when you need credit, and avoid several applications close together.";
  return {
    factor: "Credit enquiries",
    level: many ? "Watch" : "Good",
    stats: [{ value: String(recent.length), label: `in the last ${LIMITS.enquiryMonths} months` }],
    lines: [
      "Lenders check your report when you apply for credit.",
      many
        ? "One enquiry has only a small effect, but applying often in a short time can lower your score."
        : "This is a low number.",
      advice,
    ],
    advice,
    // Every enquiry, not only the recent ones, so the report needs no second list.
    table: enquiries.length
      ? {
          columns: [{ label: "Lender" }, { label: "Applied for" }, { label: "Date", right: true }, { label: "Amount", right: true }],
          rows: enquiries.map((enquiry) => [formatLender(enquiry.lender), enquiry.purpose, formatDate(enquiry.date), formatRupees(enquiry.amount)]),
        }
      : undefined,
  };
}

/** Shown for information. CIBIL doesn't list it as a major factor: R3. */
function describeDebt({ accounts }: CreditReport): Finding {
  const factor = "Total debt";
  const owing = accounts.filter((account) => account.balance > 0).sort((a, b) => b.balance - a.balance);
  if (owing.length === 0) return { factor, stats: [], lines: ["You don't owe anything on the accounts in this report."] };
  const total = (list: Account[]) => formatRupees(sum(list.map((account) => account.balance)));
  const emis = sum(owing.map((account) => account.emi));
  return {
    factor,
    stats: [{ value: total(owing), label: "owed in total" }, ...(emis ? [{ value: formatRupees(emis), label: "in EMIs a month" }] : [])],
    lines: [
      `That is ${total(owing.filter((account) => account.isCard))} on cards and ${total(owing.filter((account) => !account.isCard))} on loans.`,
      "CIBIL doesn't list total debt as a major score factor, so this is only for your information.",
    ],
    table: {
      columns: [{ label: "Account" }, { label: "Owed", right: true }, { label: "EMI a month", right: true }, { label: "Interest rate", right: true }],
      rows: owing.map((account) => [describe(account), formatRupees(account.balance), rupeesOrDash(account.emi), account.interestRate ? formatPercent(account.interestRate) : "–"]),
      total: ["Total", total(owing), rupeesOrDash(emis), ""],
    },
  };
}

function summarise(findings: Finding[]): string {
  const named = (level: Level) => findings.filter((finding) => finding.level === level).map(({ factor }) => factor.toLowerCase());
  const [fix, watch] = [named("Fix"), named("Watch")]; // Only payments and utilisation can be "Fix".
  if (fix.length) return `${fix.length === 1 ? "One thing needs" : "Two things need"} fixing first: ${joinWords(fix)}.`;
  if (watch.length) return `Nothing needs fixing now, but keep an eye on your ${joinWords(watch)}.`;
  return "Nothing needs fixing. Keep doing what you're doing.";
}

/** Fixed rules, so the same report always gives the same answer. Counts back from the report's date, not today. */
export function analyse(report: CreditReport): Analysis {
  const findings = [checkPayments(report), checkUtilisation(report), checkAge(report), checkEnquiries(report)].sort(
    (a, b) => ORDER.indexOf(a.level!) - ORDER.indexOf(b.level!),
  );
  return { summary: summarise(findings), findings: [...findings, describeDebt(report)] };
}
