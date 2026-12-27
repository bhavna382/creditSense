import { plural } from "./format";
import { addDays, daysUntil } from "./reminder";

/** RBI's overall limit, and the time to reach the Ombudsman after it ends: R7, R23. */
export const RESOLVE_DAYS = 30;
const OMBUDSMAN_DAYS = 90;

export type Result = "corrected" | "not changed";
/** A dispute the user has already raised on CIBIL's website. We only keep the countdown. */
export type DisputeDetails = {
  /** The account's name, or one of `OTHER_TOPICS`. */
  account: string;
  raisedOn: string;
  /** The dispute ID that CIBIL gave the user. */
  reference?: string;
  result?: Result;
  /** When the user last changed the result. */
  progressAt?: string;
};

export const OTHER_TOPICS = ["Personal or contact details", "A loan or card enquiry", "Something else"];

export const LINKS = {
  cibilDispute: "https://www.cibil.com/consumer-dispute-resolution",
  cibilVideo: "https://www.youtube.com/watch?v=qHU-uKKaRjs",
  cibilEscalate: "https://www.cibil.com/complaints-and-escalations",
  compensation: "https://www.cibil.com/framework-for-compensation",
  ombudsman: "https://cms.rbi.org.in",
  cybercrime: "https://cybercrime.gov.in",
  helpline: "tel:1930",
};

/** Mistakes that often aren't: R38, R39. */
export const CHECKS = [
  { title: "Is your CIBIL report less than 60 days old?", detail: "CIBIL doesn't accept disputes on older reports, so get a new one first." },
  { title: "Did you pay or close it recently?", detail: "CIBIL says a payment can take 15 to 30 days to show. If it has been longer than that, raise a dispute." },
  { title: "Is it a lender you don't recognise?", detail: "Loans taken in an app can show the name of the bank behind it, and one loan can appear more than once." },
];

/** The same for every kind of dispute: R8. */
export const CIBIL_STEPS = [
  "Log in on CIBIL's website. If you got your report from another app, sign up there first.",
  "Open your CIBIL report, scroll to the bottom and choose Raise a Dispute. Then choose Access Dispute Form.",
  "Choose the part that is wrong, such as accounts, personal details or enquiries.",
  "Pick the problem closest to yours and choose Find Solution. CIBIL shows some advice first. If it doesn't solve your problem, choose Raise a Dispute.",
  "Enter the correct details. You can add mistakes from other parts of the report to the same dispute.",
  "If it asks for bank details, check them carefully. Any compensation is paid there.",
  "Submit it, and save the dispute ID that CIBIL emails you.",
];

export type Tracker = { state: "waiting" | "late" | Result; label: string; deadline: string; ombudsmanBy: string };

/** Counted from the day the user says they raised it. */
export function track({ raisedOn, result }: Pick<DisputeDetails, "raisedOn" | "result">, today: string): Tracker {
  const deadline = addDays(raisedOn, RESOLVE_DAYS);
  const dates = { deadline, ombudsmanBy: addDays(deadline, OMBUDSMAN_DAYS) };
  if (result) return { state: result, label: result === "corrected" ? "Corrected" : "Not changed", ...dates };
  const left = daysUntil(deadline, today);
  return left < 0
    ? { state: "late", label: `${plural(-left, "day")} past the limit`, ...dates }
    : { state: "waiting", label: left === 0 ? "Last day today" : `${plural(left, "day")} left`, ...dates };
}

/** Whether a report may still show this account wrongly. A report from after the correction can be trusted again. */
export const isDisputed = (account: string, reportDate: string, disputes: DisputeDetails[]) =>
  disputes.some((item) => item.account === account && !(item.result === "corrected" && item.progressAt && reportDate > item.progressAt.slice(0, 10)));
