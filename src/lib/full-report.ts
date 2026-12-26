import { isOpen, toMark, type Table } from "./analysis";
import { formatDate, formatLender, formatPercent, formatRupees, plural } from "./format";
import type { Account, Enquiry } from "./report";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Everything the report says about one account. Leaves out what the lender didn't report. */
export function accountDetails(account: Account): { label: string; value: string }[] {
  const rows: [string, string | null | false][] = [
    ["Balance", formatRupees(account.balance)],
    ["Overdue", formatRupees(account.overdue)],
    ["Card limit", account.creditLimit !== null && formatRupees(account.creditLimit)],
    [account.isCard ? "Highest balance" : "Loan amount", formatRupees(account.highCredit)],
    ["EMI a month", account.emi !== null && formatRupees(account.emi)],
    ["Interest rate", account.interestRate !== null && formatPercent(account.interestRate)],
    ["Loan length", account.tenureMonths !== null && plural(account.tenureMonths, "month")],
    ["Written off", account.writtenOff !== null && formatRupees(account.writtenOff)],
    ["Settled for", account.settled !== null && formatRupees(account.settled)],
    ["Your role", account.ownership],
    ["Opened", formatDate(account.opened)],
    ["Closed", account.closed && formatDate(account.closed)],
    ["Last payment", account.lastPayment && formatDate(account.lastPayment)],
    ["Last updated by lender", formatDate(account.reported)],
  ];
  return rows.flatMap(([label, value]) => (value ? [{ label, value }] : []));
}

/** One row per year, newest first. Months outside the reported period stay empty. */
export function historyTable({ history }: Account): Table {
  const codes = new Map(history.map(({ month, code }) => [month, code]));
  const years = [...new Set(history.map(({ month }) => month.slice(0, 4)))].sort().reverse();
  return {
    columns: [{ label: "Year" }, ...MONTHS.map((label) => ({ label, marks: true }))],
    rows: years.map((year) => [
      year,
      ...MONTHS.map((_, index) => {
        const month = `${year}-${String(index + 1).padStart(2, "0")}`;
        return codes.has(month) ? toMark(codes.get(month)) : "";
      }),
    ]),
  };
}

export const enquiryTable = (enquiries: Enquiry[]): Table => ({
  columns: [{ label: "Lender" }, { label: "Applied for" }, { label: "Date", right: true }, { label: "Amount", right: true }],
  rows: enquiries.map((enquiry) => [formatLender(enquiry.lender), enquiry.purpose, formatDate(enquiry.date), formatRupees(enquiry.amount)]),
});

/** Open accounts first, then the most recently opened. */
export const sortAccounts = (accounts: Account[]) =>
  accounts.toSorted((a, b) => Number(isOpen(b)) - Number(isOpen(a)) || b.opened.localeCompare(a.opened));
