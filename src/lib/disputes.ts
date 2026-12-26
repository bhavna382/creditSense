import { ISSUES, nameOf, type Flag, type Issue } from "./actions";
import { formatDate, formatLender, formatMonth, formatRupees, joinWords, plural } from "./format";
import { isLate } from "./analysis";
import { addDays, daysUntil } from "./reminder";
import type { Account, CreditReport } from "./report";

/** RBI's overall limit, and the time to reach the Ombudsman after it ends: R7, R23. */
export const RESOLVE_DAYS = 30;
const OMBUDSMAN_DAYS = 90;

export type Result = "corrected" | "not changed" | "reported";
/** What we know when the dispute is opened. It is copied, so a newer report can't change it. */
export type DisputeFacts = { account: string; lender: string; issue: Issue; reportDate: string; name: string; facts: { label: string; value: string }[] };
export type DisputeProgress = {
  proof: string[];
  correction: string;
  /** Written by the AI, then filled in by us and edited by the user. */
  email?: string;
  raisedOn?: string;
  /** When the user last changed the date raised or the result. */
  progressAt?: string;
  reference?: string;
  result?: Result;
};

type Link = { name: string; url: string; use: string };
export const LINKS = {
  cibilDispute: { name: "CIBIL: raise a dispute", url: "https://www.cibil.com/consumer-dispute-resolution", use: "The official form. It is free." },
  cibilGuide: { name: "CIBIL: how disputes work", url: "https://www.cibil.com/blog/a-guide-to-cibil-dispute-resolution-process", use: "CIBIL's own explanation of each step." },
  cibilEscalate: { name: "CIBIL: complain about a reply", url: "https://www.cibil.com/complaints-escalation-procedure/", use: "Reach its nodal officers with your service request number." },
  rbiRules: { name: "RBI: 30-day rule and compensation", url: "https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12554&Mode=0", use: "The rule that sets the time limit and ₹100 a day." },
  ombudsman: { name: "RBI Ombudsman", url: "https://cms.rbi.org.in", use: "A free complaint, after you have tried the lender or CIBIL." },
  ombudsmanFaq: { name: "RBI: Ombudsman questions answered", url: "https://www.rbi.org.in/Scripts/FAQView.aspx?Id=153", use: "Check what it covers before you complain." },
  cybercrime: { name: "National Cyber Crime Portal", url: "https://cybercrime.gov.in", use: "Report identity theft or online fraud." },
  helpline: { name: "Cyber fraud helpline: 1930", url: "tel:1930", use: "The government's number for reporting financial fraud." },
} satisfies Record<string, Link>;

const CIBIL_LOGIN = "Log in to your CIBIL account. If you got your report through another app, register with CIBIL first. Open Credit Reports, then Dispute Center, then Dispute an Item."; // R8
const USUAL_HELP = [LINKS.cibilDispute, LINKS.cibilGuide, LINKS.rbiRules, LINKS.cibilEscalate, LINKS.ombudsman, LINKS.ombudsmanFaq];

type Guide = { intro: string; proof: string[]; steps: string[]; help: Link[]; /** Asked before drafting the email. Missing means we don't draft one. */ ask?: { label: string; example: string } };

/** What to do for each kind of dispute: R7, R8, R22 to R24. */
export const GUIDES: Record<Issue, Guide> = {
  status: {
    intro: "This often happens when a lender is slow to update a closed loan or a payment. Only the lender can confirm the change, so clear proof matters most.",
    proof: [
      "If the account is closed: the closure letter or no-dues certificate",
      "If a payment is wrongly marked late: the bank statement showing the date you paid",
      "If it is wrongly marked settled or written off: proof that you paid in full",
    ],
    steps: [CIBIL_LOGIN, "Choose this account, then the detail that is wrong, such as its status or a payment month.", "Enter the correct detail, submit, and save the dispute ID that CIBIL gives you."],
    help: USUAL_HELP,
    ask: { label: "What should the report say instead?", example: "I closed this loan on 12 March 2026 and have the closure letter." },
  },
  balance: {
    intro: "First compare the date on the report with your last payment. A recent payment may simply not be reported yet, so it can be worth checking a newer report.",
    proof: ["The latest loan or card statement", "Receipts or bank statement entries for payments made since", "Any letter from the lender about charges being removed"],
    steps: [CIBIL_LOGIN, "Choose this account, then the amount that is wrong: the current balance or the overdue amount.", "Enter the correct amount, submit, and save the dispute ID that CIBIL gives you."],
    help: USUAL_HELP,
    ask: { label: "What is the correct amount, and why?", example: "The overdue amount should be ₹0. I paid it on 2 December 2026." },
  },
  ownership: {
    intro: "Your role decides whether you are responsible for the debt. A joint holder or guarantor is responsible too, so check what you signed before you dispute it.",
    proof: ["The loan or card agreement showing your role", "Any letter from the lender removing you from the account"],
    steps: [CIBIL_LOGIN, "Choose this account and select the option to dispute its ownership.", "Explain your correct role, submit, and save the dispute ID that CIBIL gives you."],
    help: USUAL_HELP,
    ask: { label: "What is your correct role?", example: "I am only an add-on card user, not a joint holder." },
  },
  unknown: {
    intro: "Someone may have used your identity, or the lender may have made a mistake. Don't pay anything just to clear it, because the loan may not be yours.",
    proof: [],
    steps: [
      "Contact the lender's fraud or grievance team, using the details on its official website. Say in writing that you did not take this loan, and ask for a copy of the application.",
      "If you think it is fraud, report it on the cybercrime portal or call 1930. Keep the complaint number. Your local police station can also help.",
      "Dispute the account with CIBIL as one that doesn't belong to you.",
      "Check your reports from the other bureaus too: Experian, Equifax and CRIF High Mark.",
      "Speak to a lawyer if the lender won't act, or if you get a legal notice or recovery calls.",
    ],
    help: [LINKS.cybercrime, LINKS.helpline, LINKS.cibilDispute, LINKS.ombudsman, LINKS.ombudsmanFaq],
  },
};

const FACTS: Record<Issue, (account: Account) => [string, string | 0 | null][]> = {
  status: (account) => {
    const late = account.history.filter(({ code }) => isLate(code)).map(({ month }) => formatMonth(month));
    return [
      ["Status", account.status],
      ["Overdue", formatRupees(account.overdue)],
      ["Months marked late", late.length ? joinWords(late) : "None"],
      ["Written off", account.writtenOff && formatRupees(account.writtenOff)],
      ["Settled for", account.settled && formatRupees(account.settled)],
    ];
  },
  balance: (account) => [["Balance", formatRupees(account.balance)], ["Overdue", formatRupees(account.overdue)], ["Last payment", account.lastPayment && formatDate(account.lastPayment)]],
  ownership: (account) => [["Ownership", account.ownership], ["Status", account.status]],
  unknown: (account) => [["Lender", formatLender(account.lender)], ["Opened", formatDate(account.opened)], ["Balance", formatRupees(account.balance)]],
};

export function describeDispute({ accounts, date, name }: CreditReport, { accountId, issue }: Flag): DisputeFacts {
  const account = accounts.find(({ id }) => id === accountId)!;
  const facts = FACTS[issue](account).filter((fact): fact is [string, string] => Boolean(fact[1]));
  return {
    account: nameOf(account),
    lender: formatLender(account.lender),
    issue,
    reportDate: date,
    name,
    facts: [...facts, ["Last updated by lender", formatDate(account.reported)]].map(([label, value]) => ({ label, value })),
  };
}

/**
 * The dispute that already covers this problem, whether it is still open or finished.
 * If a newer report still shows something the lender said was corrected, that is a new dispute.
 */
export const findDispute = <T extends DisputeFacts & DisputeProgress>(disputes: T[], facts: Pick<DisputeFacts, "account" | "issue" | "reportDate">) =>
  disputes.find((item) => item.account === facts.account && item.issue === facts.issue && !(item.result === "corrected" && facts.reportDate > item.reportDate));

export type Tracker = { state: "to raise" | "waiting" | "late" | Result; label: string; deadline?: string; ombudsmanBy?: string };

/** Counted from the day the user says they raised it. */
export function track({ issue, raisedOn, result }: Pick<DisputeFacts, "issue"> & Pick<DisputeProgress, "raisedOn" | "result">, today: string): Tracker {
  const deadline = raisedOn && addDays(raisedOn, RESOLVE_DAYS);
  if (result) return { state: result, label: { corrected: "Corrected", "not changed": "Not changed", reported: "Reported" }[result], deadline };
  if (!deadline) return { state: "to raise", label: issue === "unknown" ? "Needs urgent attention" : "Not raised yet" };
  const left = daysUntil(deadline, today);
  return left < 0
    ? { state: "late", label: `${plural(-left, "day")} past the limit`, deadline, ombudsmanBy: addDays(deadline, OMBUDSMAN_DAYS) }
    : { state: "waiting", label: left === 0 ? "Last day today" : `${plural(left, "day")} left`, deadline };
}

const accountInWords = (account: string) => account.replace(/\((\w+)\)$/, "ending $1");
export const emailSubject = ({ account }: DisputeFacts) => `Incorrect information in my CIBIL report: ${accountInWords(account)}`;

const BLANKS = ["account", "report_date", "report_facts", "rbi_rule", "name"];

/** Lists and the rule get a paragraph of their own, wherever the AI put them. */
export const layOutEmail = (paragraphs: string[]) =>
  paragraphs.join("\n\n").replace(/\s*(\{\{(?:report_facts|rbi_rule)\}\})[.:]?\s*/g, "\n\n$1\n\n").replace(/\n{3,}/g, "\n\n").replace(/Regards,\s+/, "Regards,\n").trim();

/** The AI must leave a blank for every fact, and may only repeat numbers the user wrote. Returns what is wrong. */
export function findEmailProblem(email: string, correction: string): string | undefined {
  const found = [...email.matchAll(/\{\{(\w+)\}\}/g)].map(([, name]) => name).sort();
  if (found.join() !== [...BLANKS].sort().join()) return `The email's blanks are wrong: ${found.join(", ")}`;
  if (/attach|enclos/i.test(email) && !/attach|enclos/i.test(correction)) return "The email mentions attachments, which only we know";
  const numbersIn = (text: string) => text.replace(/(?<=\d),(?=\d)/g, "").match(/\d+/g) ?? [];
  const written = new Set(numbersIn(correction));
  const added = numbersIn(email).filter((number) => !written.has(number));
  return added.length ? `The email has numbers the user didn't write: ${added.join(", ")}` : undefined;
}

/** Puts the facts in. They come from the saved report, never from the AI. */
export function fillEmail(email: string, { account, reportDate, name, facts, proof }: DisputeFacts & Pick<DisputeProgress, "proof">): string {
  const attached = proof.map((item) => item.replace(/^If [^:]+: /, "").replace(/^\w/, (letter) => letter.toLowerCase()));
  const values: Record<string, string> = {
    account: accountInWords(account),
    report_date: formatDate(reportDate),
    report_facts: `The report shows:\n${facts.map(({ label, value }) => `- ${label}: ${value}`).join("\n")}`,
    rbi_rule: "RBI rules allow 30 days to resolve a complaint about credit information (circular RBI/2023-24/72).",
    name: `${formatLender(name)}\n[Add your registered mobile number]`,
  };
  const list = attached.length ? `I have attached:\n${attached.map((item) => `- ${item}`).join("\n")}\n\n` : "";
  return email.replace(/Regards,\n(?!.*Regards,\n)/s, `${list}Regards,\n`).replace(/\{\{(\w+)\}\}/g, (blank, key) => values[key] ?? blank);
}

/** The address is left empty. A guessed one could send the user's details to a stranger. */
export const mailLink = (subject: string, body: string) =>
  `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\r?\n/g, "\r\n"))}`;
