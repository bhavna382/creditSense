import { formatDate, plural } from "./format";
import type { Dispute, PaymentDate, SavedReport } from "./store";

export type Step = { at: string; title: string; detail: string; /** What to clear if the user marked this by accident. */ undo?: string[] };

const UNDO_HOURS = 24;
/** Undo is only for accidents, so it goes away after a day. */
export const canUndo = ({ at, undo }: Step, now = new Date()) => Boolean(undo) && now.getTime() - new Date(at).getTime() < UNDO_HOURS * 3_600_000;

/** We only know what the user told us, so nothing here claims a payment was made. */
const DONE_TITLES: Record<string, string> = {
  overdue: "Marked overdue amount as paid",
  utilisation: "Marked card payment as done",
  reminders: "Marked reminders as set up",
};

function disputeStep({ createdAt, progressAt, raisedOn, result, account }: Dispute): Step {
  const title = result
    ? { corrected: "Got a mistake corrected", "not changed": "Got a dispute reply", reported: "Reported an unknown account" }[result]
    : raisedOn ? "Raised a dispute" : "Started a dispute";
  return { at: result || raisedOn ? (progressAt ?? createdAt) : createdAt, title, detail: account };
}

/** What the user has done so far, newest first. Built from saved data, so undoing something removes it here too. */
export function takenSteps({ reports, dates, disputes }: { reports: SavedReport[]; dates: PaymentDate[]; disputes: Dispute[] }): Step[] {
  const steps = new Map<string, Step>();

  // Oldest last, so checking the same report again doesn't count twice.
  for (const { data, fetchedAt } of reports) {
    if (fetchedAt) steps.set(`report ${data.date}`, { at: fetchedAt, title: "Checked your credit report", detail: `Report from ${formatDate(data.date)}` });
  }

  // A newer report keeps some finished actions, so the same one can appear twice.
  const done = new Map(reports.flatMap(({ doneAt = {} }) => Object.entries(doneAt)).map(([key, at]) => [`${key} ${at}`, { key, at }]));
  const autopay = new Map<string, string[]>();
  for (const { key, at } of done.values()) {
    if (key.startsWith("autopay:")) autopay.set(at, [...(autopay.get(at) ?? []), key.slice("autopay:".length)]);
    else steps.set(`${key} ${at}`, { at, title: DONE_TITLES[key] ?? "Marked an action as done", detail: "", undo: [key] });
  }
  for (const [at, accounts] of autopay) {
    steps.set(`autopay ${at}`, { at, title: "Marked autopay as set up", detail: accounts.length === 1 ? accounts[0] : plural(accounts.length, "account"), undo: accounts.map((name) => `autopay:${name}`) });
  }

  for (const { savedAt, account, kind } of dates) {
    if (savedAt) steps.set(`${kind} ${account}`, { at: savedAt, title: `Saved a ${kind}`, detail: account });
  }
  for (const dispute of disputes) steps.set(dispute.id, disputeStep(dispute));

  return [...steps.values()].sort((a, b) => b.at.localeCompare(a.at));
}
