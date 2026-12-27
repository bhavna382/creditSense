"use client";

import Link from "next/link";
import { useState } from "react";
import type { ActionId } from "@/lib/actions";
import { availableButtons, BUTTONS, cleanButtons, linkOf, type Button, type Session } from "@/lib/assistant";
import { latestReport } from "@/lib/store";
import { RaiseDispute } from "./raise-dispute";
import { useActions } from "./use-actions";

const STYLE = "rounded-xl border border-brand bg-white px-4 py-2.5 text-left font-semibold text-brand hover:bg-brand-soft";

/** The buttons under an answer. They are checked again here, because the report may have changed since. */
export function ChatButtons({ buttons, session, onLeave }: { buttons: Button[]; session: Session; /** Called when a button leads to another page. */ onLeave: () => void }) {
  const report = latestReport(session.reports);
  const { open, dialog } = useActions(report);
  const [dispute, setDispute] = useState<Button | null>(null);
  const usable = cleanButtons(buttons, availableButtons(session), report);
  if (usable.length === 0) return null;

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {usable.map((button) => {
        const { id } = button;
        const href = linkOf(button);
        const label = `${BUTTONS[id].label} →`;
        return href ? (
          <Link key={id} href={href} onClick={onLeave} className={STYLE}>{label}</Link>
        ) : (
          <button key={id} onClick={() => (id === "dispute" ? setDispute(button) : open(id as ActionId))} className={STYLE}>{label}</button>
        );
      })}
      {dialog}
      {dispute && report && <RaiseDispute report={report} start={dispute} onClose={() => setDispute(null)} />}
    </div>
  );
}
