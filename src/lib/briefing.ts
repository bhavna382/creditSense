import { ISSUES } from "./actions";
import { analyse, bandOf, describe, isLate, isOpen, LIMITS, monthsBetween } from "./analysis";
import { hideIdentity, type Session } from "./assistant";
import { reasonsToWait } from "./cards";
import { track } from "./disputes";
import { formatDate, formatLender, formatMonth, formatPercent, formatRupees, joinWords } from "./format";
import { nextSteps } from "./next-steps";
import { takenSteps } from "./progress";
import { latestReport, type Account } from "./report";

const list = (items: string[]) => items.map((item) => `- ${item}`).join("\n") || "- None";

/** Home asks for this first too, so nobody pays for something that isn't theirs. */
const CHECK_FIRST = 'button "report": Check your report for mistakes. The user hasn\'t told us yet whether every account and amount is right.';

function describeAccount(account: Account, problems: string[]): string {
  const late = account.history.filter(({ code }) => isLate(code)).map(({ month }) => formatMonth(month));
  return [
    `accountId ${account.id}: ${describe(account)}`,
    isOpen(account) ? "open" : "closed",
    `opened ${formatDate(account.opened)}`,
    `owes ${formatRupees(account.balance)}`,
    account.creditLimit && `limit ${formatRupees(account.creditLimit)}, ${formatPercent((account.balance * 100) / account.creditLimit)} used`,
    account.overdue > 0 && `overdue ${formatRupees(account.overdue)}`,
    account.emi && `EMI ${formatRupees(account.emi)}`,
    account.interestRate && `interest ${formatPercent(account.interestRate)}`,
    late.length > 0 && `late in ${joinWords(late)}`,
    account.settled && "settled",
    account.writtenOff && "written off",
    problems.length > 0 && `the user says this is wrong: ${problems.join(", ")}`,
  ].filter(Boolean).join(", ");
}

/** What the AI gets to know about the user. No name, phone, PAN, account number or control number is included. */
export function briefing(session: Session, today: string): string {
  const { user, reports, dates, disputes } = session;
  const report = latestReport(reports);
  if (!report) return `Today is ${formatDate(today)}.\nThe user hasn't fetched their credit report yet, so we know nothing about their score, loans or cards.`;

  const { data, flags = [] } = report;
  const { summary, findings } = analyse(data);
  const { todo } = nextSteps(report, disputes);
  const unchecked = data.accounts.length > 0 && !report.flags;
  const wait = reasonsToWait(report);
  const recent = data.enquiries.filter(({ date }) => monthsBetween(date, data.date) < LIMITS.enquiryMonths);
  const earlier = reports.filter((item) => item.data.date < data.date && item.data.score).map((item) => `${item.data.score} on ${formatDate(item.data.date)}`);

  const text = [
    `Today is ${formatDate(today)}. The latest report is from ${formatDate(data.date)}.`,
    data.score === null ? "Score: none yet. There isn't enough credit history. This is not a bad score." : `Score: ${data.score} out of 900, which we call ${bandOf(data.score).name}.`,
    earlier.length > 0 && `Earlier scores: ${[...new Set(earlier)].join(", ")}`,
    data.accounts.length > 0 && `Our analysis: ${summary}\n${list(findings.map(({ factor, lines }) => `${factor}: ${lines.join(" ")}`))}`,
    `Accounts:\n${list(data.accounts.map((account) => describeAccount(account, flags.filter(({ accountId }) => accountId === account.id).map(({ issue }) => ISSUES[issue].title))))}`,
    `Lenders that checked the report in the last ${LIMITS.enquiryMonths} months:\n${list(recent.map(({ lender, purpose, date }) => `${formatLender(lender)}, ${purpose}, ${formatDate(date)}`))}`,
    `Next steps from our rules, most important first:\n${list([...(unchecked ? [CHECK_FIRST] : []), ...todo.map(({ id, title, value, detail, accounts }) => `button "${id}": ${title}${value ? `, ${value}` : ""}. ${detail}${accounts.some(({ note }) => note) ? ` ${accounts.map(({ name, note }) => `${name}: ${note}`).join("; ")}.` : ""}`)])}`,
    wait.length > 0 && `Reasons to wait before applying for any new card or loan:\n${list(wait)}`,
    `Done by the user lately:\n${list(takenSteps(session).slice(0, 8).map(({ title, detail, at }) => `${title}${detail ? `, ${detail}` : ""}, ${formatDate(at.slice(0, 10))}`))}`,
    dates.length > 0 && `Saved dates:\n${list(dates.map(({ account, kind, day }) => `${account}: ${kind} is day ${day} of each month`))}`,
    disputes.length > 0 && `Disputes:\n${list(disputes.map((dispute) => `${dispute.account}: ${ISSUES[dispute.issue].title}, ${track(dispute, today).label}`))}`,
  ].filter(Boolean).join("\n\n");

  // Account names end with the last four digits, such as "(6604)".
  return hideIdentity(text.replace(/ \([A-Z0-9]{4}\)/g, ""), [data.name, user.name]);
}
