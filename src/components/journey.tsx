"use client";

import { useRouter } from "next/navigation";
import { isInfo, type ActionId } from "@/lib/actions";
import { formatWhen } from "@/lib/format";
import { canUndo, takenSteps, type Step } from "@/lib/progress";
import { undoDone, type SavedReport, type sessionOf } from "@/lib/store";
import { Icon, type IconName } from "./icons";
import { useActions } from "./use-actions";

const SHOWN = 3;
const ACTION_ICON: Record<ActionId, IconName> = { dispute: "flag", overdue: "card", utilisation: "gauge", autopay: "repeat", reminders: "bell" };

/** A finished step and the line to the next one, which is dashed when that is still to do. */
function Done({ step, last }: { step: Step; last: boolean }) {
  return (
    <li className="relative flex gap-4 pb-6 md:w-[22%] md:flex-col md:gap-3 md:pr-4 md:pb-0">
      <span
        aria-hidden
        className={`absolute top-14 bottom-2 left-[1.4375rem] border-l-2 md:top-[1.4375rem] md:right-2 md:bottom-auto md:left-15 md:border-t-2 md:border-l-0 ${last ? "border-dashed border-brand/50" : "border-green-300"}`}
      />
      <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-800"><Icon name="check" className="size-6" /></span>
      <div className="min-w-0">
        <p className="leading-snug font-semibold">{step.title}</p>
        {step.detail && <p className="mt-0.5 text-sm break-words text-muted">{step.detail}</p>}
        <p className="text-sm text-muted">{formatWhen(step.at)}</p>
        {canUndo(step) && <button onClick={() => undoDone(step.undo!)} aria-label={`Undo: ${step.title}`} className="text-sm font-semibold text-brand hover:underline">Undo</button>}
      </div>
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
      ? { icon: "book" as const, title: "Learn how to start", cta: "Show me the basics", go: () => router.push("/toolkit/basics") }
      : !report.checked
        ? { icon: "report" as const, title: "Check your report for mistakes", cta: "Check now", go: () => router.push("/home/report#error-check") }
        : todo[0] && { icon: ACTION_ICON[todo[0].id], title: todo[0].title, cta: todo[0].cta, go: () => open(todo[0].id) };
  const label = !next ? "All done for now" : next.title === todo[0]?.title && isInfo(todo[0].id) ? "What is hurting your score" : "Next step";

  return (
    <section aria-labelledby="journey" className="rounded-2xl border border-line bg-white p-5 md:p-6">
      <h2 id="journey" className="heading">
        {recent.length ? "Your recent progress" : "Your first step"}
      </h2>
      <ol className="mt-5 flex flex-col md:flex-row">
        {recent.map((step, index) => <Done key={step.at + step.title + step.detail} step={step} last={index === recent.length - 1} />)}
        <li className="flex min-w-0 flex-1 flex-wrap items-center gap-4 rounded-2xl bg-brand-soft p-5">
          <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand text-white"><Icon name={next ? next.icon : "check"} className="size-[22px]" /></span>
          <div className="min-w-40 flex-1">
            <p className="text-sm font-semibold text-brand">{label}</p>
            <p className="subheading leading-snug">{next ? next.title : "Refresh your score in a month or so"}</p>
          </div>
          {next && <button onClick={next.go} className="rounded-xl bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand/90">{next.cta}</button>}
        </li>
      </ol>
      {dialog}
    </section>
  );
}
