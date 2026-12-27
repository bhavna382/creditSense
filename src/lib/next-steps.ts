import { getActions, isMarkedDone } from "./actions";
import type { DisputeDetails } from "./disputes";
import type { SavedReport } from "./store";

/** What is left to do and what is done for a report. Home and the chat both use this, so they always agree. */
export function nextSteps(report: SavedReport | undefined, disputes: DisputeDetails[], today: string) {
  if (!report) return { todo: [], done: [] };
  const actions = getActions(report.data, disputes, today);
  return { todo: actions.filter((action) => !isMarkedDone(action, report.done)), done: actions.filter((action) => isMarkedDone(action, report.done)) };
}
