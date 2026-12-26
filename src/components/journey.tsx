"use client";

import { useRouter } from "next/navigation";
import { formatWhen } from "@/lib/format";
import { canUndo, takenSteps } from "@/lib/progress";
import { undoDone, type SavedReport, type sessionOf } from "@/lib/store";
import { useActions } from "./use-actions";

const SHOWN = 3;
const CTA = "mt-2 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand/90";

function Stop({ mark, next, last, children }: { mark: string; next?: boolean; last?: "solid" | "dashed"; children: React.ReactNode }) {
  return (
    <li className="relative flex flex-1 gap-4 pb-8 last:pb-0 md:flex-col md:items-center md:gap-3 md:px-3 md:pb-0 md:text-center">
      {last && (
        <span
          aria-hidden
          className={`absolute top-12 bottom-0 left-[1.4375rem] border-l-2 md:top-6 md:right-[calc(-50%+1.75rem)] md:bottom-auto md:left-[calc(50%+1.75rem)] md:border-t-2 md:border-l-0 ${last === "dashed" ? "border-dashed border-brand/50" : "border-green-700"}`}
        />
      )}
      <span aria-hidden className={`flex size-12 shrink-0 items-center justify-center rounded-full text-xl font-bold ${next ? "border-2 border-dashed border-brand text-brand" : "bg-green-700 text-white"}`}>{mark}</span>
      <div>{children}</div>
    </li>
  );
}

/** The latest things the user did, and the one thing to do next. */
export function Journey({ session, report }: { session: NonNullable<ReturnType<typeof sessionOf>>; report: SavedReport }) {
  const router = useRouter();
  const { todo, open, dialog } = useActions(report);
  const recent = takenSteps(session).slice(0, SHOWN).reverse();

  const next =
    report.data.score === null
      ? { title: "Learn how to start", cta: "Show me the basics", go: () => router.push("/toolkit/basics") }
      : !report.flags
        ? { title: "Check your report for mistakes", cta: "Check now", go: () => router.push("/home/report#error-check") }
        : todo[0] && { title: todo[0].title, cta: todo[0].cta, go: () => open(todo[0].id) };

  return (
    <section aria-labelledby="journey" className="rounded-2xl border border-line bg-white p-5 md:p-6">
      <h2 id="journey" className="text-xl font-semibold">
        {recent.length ? "Your recent progress" : "Your first step"}
      </h2>
      <ol className="mt-6 flex flex-col md:flex-row">
        {recent.map((step, index) => (
          <Stop key={step.at + step.title + step.detail} mark="✓" last={index < recent.length - 1 ? "solid" : "dashed"}>
            <p className="font-semibold">{step.title}</p>
            {step.detail && <p className="text-sm text-muted">{step.detail}</p>}
            <p className="text-sm text-muted">{formatWhen(step.at)}</p>
            {canUndo(step) && <button onClick={() => undoDone(step.undo!)} aria-label={`Undo: ${step.title}`} className="text-sm font-semibold text-brand hover:underline">Undo</button>}
          </Stop>
        ))}
        <Stop next mark={next ? "→" : "★"}>
          <p className="text-sm font-semibold text-brand">{next ? "Next" : "All done for now"}</p>
          <p className="font-semibold">{next ? next.title : "Refresh your score in a month or so"}</p>
          {next && <button onClick={next.go} className={CTA}>{next.cta}</button>}
        </Stop>
      </ol>
      {dialog}
    </section>
  );
}
