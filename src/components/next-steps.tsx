"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { getActions, MAX_CARDS, type ActionId } from "@/lib/actions";
import { describeDispute } from "@/lib/disputes";
import { openDispute, setDone, useSession, type SavedReport } from "@/lib/store";
import { ActionCard } from "./action-card";
import { ActionDialog } from "./action-dialog";
import { ErrorCheck } from "./error-check";

function ActionList({ report }: { report: SavedReport }) {
  const [openId, setOpenId] = useState<ActionId | null>(null);
  const [showAll, setShowAll] = useState(false);
  const router = useRouter();
  const disputes = useSession()?.disputes ?? [];

  /** Disputes have their own page. Every other action opens here. */
  function open(id: ActionId) {
    if (id !== "dispute") return setOpenId(id);
    const ids = report.flags!.map((flag) => openDispute(report.id, describeDispute(report.data, flag)));
    router.push(ids.length === 1 ? `/disputes/${ids[0]}` : "/disputes");
  }

  const isResolved = (facts: ReturnType<typeof describeDispute>) =>
    disputes.some((item) => item.reportId === report.id && item.account === facts.account && item.issue === facts.issue && item.result);

  const actions = getActions(report.data, report.flags);
  const isDone = ({ id }: { id: ActionId }) =>
    id === "dispute" ? report.flags!.every((flag) => isResolved(describeDispute(report.data, flag))) : Boolean(report.done?.includes(id));
  const todo = actions.filter((action) => !isDone(action));
  const done = actions.filter(isDone);
  const opened = actions.find(({ id }) => id === openId);
  const hidden = todo.length - MAX_CARDS;

  return (
    <section aria-labelledby="next-steps" className="space-y-4">
      <h2 id="next-steps" className="text-xl font-semibold">{todo.length ? "What to do next" : "You've done everything on this list"}</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {(showAll ? todo : todo.slice(0, MAX_CARDS)).map(({ id, title, value, detail, cta }) => (
          <ActionCard key={id} title={title} value={value} detail={detail} cta={cta} onClick={() => open(id)} />
        ))}
      </div>
      {hidden > 0 && (
        <button onClick={() => setShowAll(!showAll)} className="font-semibold text-brand hover:underline">
          {showAll ? "See less" : `See ${hidden} more`}
        </button>
      )}
      {done.length > 0 && (
        <ul aria-label="Done" className="divide-y divide-line rounded-2xl border border-line bg-white px-5 py-1">
          {done.map(({ id, title }) => (
            <li key={id} className="flex justify-between gap-4 py-2">
              <span><span aria-hidden className="mr-2 text-green-800">✓</span>{title}<span className="text-muted">, done</span></span>
              <button onClick={() => (id === "dispute" ? open(id) : setDone(report.id, id, false))} className="font-semibold text-brand hover:underline">
                {id === "dispute" ? "Open" : "Undo"}
              </button>
            </li>
          ))}
        </ul>
      )}
      {opened && <ActionDialog key={opened.id} action={opened} onDone={() => setDone(report.id, opened.id, true)} onClose={() => setOpenId(null)} />}
    </section>
  );
}

/** Errors come first, because nobody should pay for a mistake. */
export function NextSteps({ report }: { report: SavedReport }) {
  return (
    <>
      <ErrorCheck report={report} />
      {report.flags && <ActionList report={report} />}
    </>
  );
}
