"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ActionId } from "@/lib/actions";
import { nextSteps } from "@/lib/next-steps";
import { openDispute, useSession, type SavedReport } from "@/lib/store";
import { ActionDialog } from "./action-dialog";

/** The next steps for a report, and a way to open each one. */
export function useActions(report?: SavedReport) {
  const [openId, setOpenId] = useState<ActionId | null>(null);
  const router = useRouter();
  const { problems, todo, done } = nextSteps(report, useSession()?.disputes ?? []);

  /** Disputes have their own page. Every other action opens in a dialog. */
  function open(id: ActionId) {
    if (id !== "dispute") return setOpenId(id);
    const ids = problems.map(openDispute);
    router.push(ids.length === 1 ? `/disputes/${ids[0]}` : "/home/disputes");
  }

  const opened = [...todo, ...done].find(({ id }) => id === openId);
  return { todo, open, dialog: report && opened && <ActionDialog key={opened.id} report={report} action={opened} onClose={() => setOpenId(null)} /> };
}
