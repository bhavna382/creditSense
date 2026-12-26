"use client";

import { useState } from "react";
import { doneKeys, MAX_CARDS } from "@/lib/actions";
import { setDone, type SavedReport } from "@/lib/store";
import { ActionCard } from "./action-card";
import { ErrorCheck } from "./error-check";
import { useActions } from "./use-actions";

function ActionList({ report }: { report: SavedReport }) {
  const [showAll, setShowAll] = useState(false);
  const { todo, done, open, dialog } = useActions(report);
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
          {done.map((action) => (
            <li key={action.id} className="flex justify-between gap-4 py-2">
              <span><span aria-hidden className="mr-2 text-green-800">✓</span>{action.title}<span className="text-muted">, done</span></span>
              <button
                onClick={() => (action.id === "dispute" ? open("dispute") : setDone(report.id, [action.id, ...doneKeys(action)], false))}
                className="font-semibold text-brand hover:underline"
              >
                {action.id === "dispute" ? "Open" : "Undo"}
              </button>
            </li>
          ))}
        </ul>
      )}
      {dialog}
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
