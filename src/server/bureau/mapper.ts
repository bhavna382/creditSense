import type { Account, CreditReport, PaymentMonth } from "@/lib/report";
import { cibilResponse, type CibilAccount } from "./schema";

// Codes: see R15 in my research notes. Only the ones our demo data uses.
const CARD = "10";
const PAN = "01";
const LOAN_TYPES: Record<string, string> = {
  "01": "Auto Loan",
  "02": "Housing Loan",
  "05": "Personal Loan",
  [CARD]: "Credit Card",
  "13": "Two-Wheeler Loan",
};
const OWNERSHIP: Record<number, string> = { 1: "Individual", 4: "Joint" };

const loanType = (code: string) => LOAN_TYPES[code] ?? "Other loan";

/** "28112024" → "2024-11-28" */
export function toDate(ddmmyyyy: string): string {
  const iso = `${ddmmyyyy.slice(4)}-${ddmmyyyy.slice(2, 4)}-${ddmmyyyy.slice(0, 2)}`;
  const parsed = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== iso) throw new Error(`Invalid date: ${ddmmyyyy}`);
  return iso;
}

const toOptionalDate = (value?: string) => (value ? toDate(value) : null);

/** The bureau sends -1 when it has no value. */
const toOptionalAmount = (value?: number) => (value === undefined || value < 0 ? null : value);

/** "9800000020" → "••••••0020" */
export const mask = (value?: string) => (value && value.length > 4 ? "•".repeat(value.length - 4) + value.slice(-4) : null);

/** "00786" → 786. "-1" means there isn't enough history to score. */
export function toScore(raw: string): number | null {
  const score = Number(raw);
  if (score === -1) return null;
  if (!(score >= 300 && score <= 900)) throw new Error(`Unexpected score: ${raw}`);
  return score;
}

/** Splits "STD029000" into one code per month, walking back from the newest month. */
export function toHistory(packed: string, start: string, end: string): PaymentMonth[] {
  const [year, month] = toDate(start).split("-").map(Number);
  const history = (packed.match(/.{3}/g) ?? []).map((code, index) => ({
    month: new Date(Date.UTC(year, month - 1 - index)).toISOString().slice(0, 7),
    code,
  }));
  if (history.at(-1)?.month !== toDate(end).slice(0, 7)) throw new Error("Payment history doesn't match its dates");
  return history;
}

const toAccount = (raw: CibilAccount): Account => ({
  id: raw.index,
  lender: raw.memberShortName,
  numberEnding: raw.accountNumber.slice(-4),
  type: loanType(raw.accountType),
  isCard: raw.accountType === CARD,
  ownership: OWNERSHIP[raw.ownershipIndicator] ?? "Other",
  status: raw.dateClosed ? "Closed" : "Active",
  opened: toDate(raw.dateOpened),
  lastPayment: toOptionalDate(raw.lastPaymentDate),
  closed: toOptionalDate(raw.dateClosed),
  reported: toDate(raw.dateReported),
  highCredit: raw.highCreditAmount,
  creditLimit: toOptionalAmount(raw.creditLimit),
  balance: raw.currentBalance,
  overdue: raw.amountOverdue,
  writtenOff: toOptionalAmount(raw.woAmountTotal),
  settled: toOptionalAmount(raw.settlementAmount),
  emi: toOptionalAmount(raw.emiAmount),
  interestRate: toOptionalAmount(raw.interestRate),
  tenureMonths: toOptionalAmount(raw.paymentTenure),
  history: toHistory(raw.paymentHistory, raw.paymentStartDate, raw.paymentEndDate),
});

/** Throws if anything is missing or doesn't add up, because a wrong analysis is worse than none. */
export function toCreditReport(response: unknown): CreditReport {
  const { consumerCreditData, consumerSummaryData } = cibilResponse.parse(response);
  const [consumer] = consumerCreditData;
  const { accountSummary, inquirySummary } = consumerSummaryData;

  const accounts = consumer.accounts.map(toAccount);
  const totalBalance = accounts.reduce((total, account) => total + account.balance, 0);
  if (accounts.length !== accountSummary.totalAccounts) throw new Error("Account count doesn't match the summary");
  if (totalBalance !== accountSummary.currentBalance) throw new Error("Total balance doesn't match the summary");
  if (consumer.enquiries.length !== inquirySummary.totalInquiry) throw new Error("Enquiry count doesn't match the summary");

  return {
    name: consumer.names[0].name,
    profile: { phone: mask(consumer.telephones[0]?.telephoneNumber), pan: mask(consumer.ids.find(({ idType }) => idType === PAN)?.idNumber) },
    controlNumber: String(consumer.tuefHeader.enquiryControlNumber),
    date: toDate(consumer.tuefHeader.dateProcessed),
    score: toScore(consumer.scores[0].score),
    accounts,
    enquiries: consumer.enquiries.map((enquiry) => ({
      lender: enquiry.memberShortName,
      date: toDate(enquiry.enquiryDate),
      purpose: loanType(enquiry.enquiryPurpose),
      amount: enquiry.enquiryAmount,
    })),
  };
}
