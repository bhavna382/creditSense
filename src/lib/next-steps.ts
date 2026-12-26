import { getActions, isMarkedDone, type Action } from "./actions";
import { describeDispute, findDispute, type DisputeFacts, type DisputeProgress } from "./disputes";
import type { SavedReport } from "./store";

/** What is left to do and what is done for a report. Home and the chat both use this, so they always agree. */
export function nextSteps(report: SavedReport | undefined, disputes: (DisputeFacts & DisputeProgress)[]) {
  if (!report) return { problems: [], todo: [], done: [] };
  const problems = (report.flags ?? []).map((flag) => describeDispute(report.data, flag));
  const isDone = (action: Action) => (action.id === "dispute" ? problems.every((facts) => findDispute(disputes, facts)?.result) : isMarkedDone(action, report.done));
  const actions = getActions(report.data, report.flags);
  return { problems, todo: actions.filter((action) => !isDone(action)), done: actions.filter(isDone) };
}
