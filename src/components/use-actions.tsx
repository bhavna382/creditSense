"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { getActions, isMarkedDone, type Action, type ActionId } from "@/lib/actions";
import { describeDispute, findDispute } from "@/lib/disputes";
import { openDispute, useSession, type SavedReport } from "@/lib/store";
import { ActionDialog } from "./action-dialog";

/** What is left to do and what is done for a report. Chat and Home both use this, so they always agree. */
export function useActions(report: SavedReport) {
  const [openId, setOpenId] = useState<ActionId | null>(null);
  const router = useRouter();
  const disputes = useSession()?.disputes ?? [];
  const problems = (report.flags ?? []).map((flag) => describeDispute(report.data, flag));

  /** Disputes have their own page. Every other action opens in a dialog. */
  function open(id: ActionId) {
    if (id !== "dispute") return setOpenId(id);
    const ids = problems.map(openDispute);
    router.push(ids.length === 1 ? `/disputes/${ids[0]}` : "/home/disputes");
  }

  const isDone = (action: Action) => (action.id === "dispute" ? problems.every((facts) => findDispute(disputes, facts)?.result) : isMarkedDone(action, report.done));
  const actions = getActions(report.data, report.flags);
  const opened = actions.find(({ id }) => id === openId);
  return {
    todo: actions.filter((action) => !isDone(action)),
    done: actions.filter(isDone),
    open,
    dialog: opened && <ActionDialog key={opened.id} report={report} action={opened} onClose={() => setOpenId(null)} />,
  };
}
