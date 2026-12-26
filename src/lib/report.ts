export type PaymentMonth = { month: string; code: string };

export type Account = {
  id: string;
  lender: string;
  /** Last four characters only. */
  numberEnding: string;
  type: string;
  isCard: boolean;
  ownership: string;
  status: "Active" | "Closed";
  opened: string;
  lastPayment: string | null;
  closed: string | null;
  reported: string;
  highCredit: number;
  creditLimit: number | null;
  balance: number;
  overdue: number;
  writtenOff: number | null;
  settled: number | null;
  emi: number | null;
  interestRate: number | null;
  tenureMonths: number | null;
  /** Newest month first. */
  history: PaymentMonth[];
};

export type Enquiry = { lender: string; date: string; purpose: string; amount: number };

/** Our own format. Nothing outside src/server/bureau knows what CIBIL's looks like. */
export type CreditReport = {
  name: string;
  /** Hidden except for the last four characters. Missing on reports saved before we showed it. */
  profile?: { phone: string | null; pan: string | null };
  controlNumber: string;
  /** All dates are YYYY-MM-DD and all amounts are rupees. */
  date: string;
  /** null means there isn't enough history to score. It is not a low score. */
  score: number | null;
  accounts: Account[];
  enquiries: Enquiry[];
};

/** The newest by date, or the last one fetched if several share it. */
export const latestReport = <T extends { data: CreditReport }>(reports: T[]) =>
  reports.reduce<T | undefined>((best, report) => (best && best.data.date >= report.data.date ? best : report), undefined);
