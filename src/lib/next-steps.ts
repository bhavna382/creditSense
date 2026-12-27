import { getActions, isInfo, isMarkedDone, type Action } from "./actions";
import type { DisputeDetails } from "./disputes";
import type { SavedReport } from "./store";

/**
 * What is left to do and what is done for a report. Home and the chat both use this, so they always agree.
 * `plan` is for the chat: it keeps what is hurting the score, even after the user has seen it on Home.
 */
export function nextSteps(report: SavedReport | undefined, disputes: DisputeDetails[], today: string) {
  if (!report) return { todo: [], done: [], plan: [] };
  const actions = getActions(report.data, disputes, today);
  const isDone = (action: Action) => isMarkedDone(action, report.done);
  return {
    todo: actions.filter((action) => !isDone(action)),
    done: actions.filter(isDone),
    plan: actions.filter((action) => isInfo(action.id) || !isDone(action)),
  };
}
