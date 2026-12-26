"use client";

import { useState } from "react";
import { writeEmail } from "@/lib/ask";
import { emailSubject, fillEmail, GUIDES, mailLink, RESOLVE_DAYS, track } from "@/lib/disputes";
import { formatDate } from "@/lib/format";
import { daysUntil, todayInIndia } from "@/lib/reminder";
import { changeDispute, type Dispute } from "@/lib/store";
import { CopyButton } from "./copy-button";

const PRIMARY = "inline-block rounded-xl bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand/90 disabled:opacity-40";
const SECONDARY = "rounded-xl border border-line px-5 py-2.5 font-semibold hover:border-brand";
const LINK = "font-semibold text-brand hover:underline";
const FIELD = "mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2.5";

/** Plain numbered list, used for short advice. */
const Steps = ({ items }: { items: string[] }) => (
  <ol className="list-decimal space-y-2 pl-5">{items.map((item) => <li key={item}>{item}</li>)}</ol>
);

/** Numbered circles joined by a line, for steps that happen in order. */
export const Timeline = ({ items, urgent }: { items: string[]; urgent?: boolean }) => (
  <ol>
    {items.map((item, index) => (
      <li key={item} className="relative flex gap-5 pb-7 last:pb-0">
        {index < items.length - 1 && <span aria-hidden className="absolute top-9 bottom-0 left-[1.0625rem] w-0.5 bg-line" />}
        <span aria-hidden className={`flex size-9 shrink-0 items-center justify-center rounded-full font-semibold text-white ${urgent ? "bg-critical" : "bg-brand"}`}>
          {index + 1}
        </span>
        <span className="pt-1">{item}</span>
      </li>
    ))}
  </ol>
);

export function ProofList({ dispute: { id, issue, proof } }: { dispute: Dispute }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {GUIDES[issue].proof.map((item) => (
        <li key={item}>
          <label className="flex cursor-pointer gap-4 py-3 hover:text-brand">
            <input
              type="checkbox"
              checked={proof.includes(item)}
              onChange={(event) => changeDispute(id, { proof: event.target.checked ? [...proof, item] : proof.filter((other) => other !== item) })}
              className="mt-1 size-5 shrink-0 accent-brand"
            />
            {item}
          </label>
        </li>
      ))}
    </ul>
  );
}

function EmailDraft({ dispute }: { dispute: Dispute }) {
  const { id, issue, lender, correction, email } = dispute;
  const ask = GUIDES[issue].ask!;
  const [writing, setWriting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function write() {
    setWriting(true);
    setError(null);
    try {
      changeDispute(id, { email: fillEmail(await writeEmail(dispute), dispute) });
    } catch (problem) {
      setError((problem as Error).message);
    }
    setWriting(false);
  }

  return (
    <>
      <label className="block font-medium">
        {ask.label}
        <textarea value={correction} maxLength={1000} disabled={writing} onChange={(event) => changeDispute(id, { correction: event.target.value })} placeholder={`For example: ${ask.example}`} rows={2} className={`${FIELD} font-normal`} />
      </label>
      <div>
        <button disabled={writing || !correction.trim()} onClick={write} className={email === undefined ? PRIMARY : `bg-white ${SECONDARY} disabled:opacity-40`}>
          {writing ? "Writing your email…" : error ? "Try again" : email === undefined ? "Write my email" : "Write it again"}
        </button>
        {error && <p role="alert" className="mt-3 text-red-700">{error}</p>}
        <p className="mt-3 text-sm text-muted">
          Google&apos;s AI writes the email from what you type above. Your name, account and amounts are added here in your browser.
          {email !== undefined && " Writing it again replaces your edits."}
        </p>
      </div>
      {email !== undefined && (
        <>
          <label className="block font-medium">
            Your email (you can edit it)
            <textarea value={email} disabled={writing} onChange={(event) => changeDispute(id, { email: event.target.value })} rows={18} className={`${FIELD} font-normal leading-relaxed`} />
          </label>
          <div className="flex flex-wrap gap-3">
            <a href={mailLink(emailSubject(dispute), email)} className={PRIMARY}>Open in my email app</a>
            <CopyButton label="Copy email" text={`${emailSubject(dispute)}\n\n${email}`} />
          </div>
          <p className="text-sm text-muted">
            Before you send it: add the grievance officer&apos;s address from {lender}&apos;s official website, fill in anything in [brackets], and attach your proof. We don&apos;t send anything for you.
          </p>
        </>
      )}
    </>
  );
}

/** Two grid items: the offer in its own column, then the draft across the full width once the user asks for it. */
export function EmailLender({ dispute }: { dispute: Dispute }) {
  const [open, setOpen] = useState(false);
  const label = open ? "Hide the draft" : dispute.correction || dispute.email ? "Open my draft" : "Draft an email";
  return (
    <>
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Email {dispute.lender} (optional)</h2>
        <p className="mt-4">CIBIL can only change what the lender confirms, so it can help to write to {dispute.lender} as well. Tell us what is correct and we will draft it with the details from your report and the proof you ticked.</p>
        <button aria-expanded={open} onClick={() => setOpen(!open)} className={`mt-5 ${open ? `bg-white ${SECONDARY}` : PRIMARY}`}>{label}</button>
      </div>
      {open && <div className="space-y-5 md:col-span-2"><EmailDraft dispute={dispute} /></div>}
    </>
  );
}

export function TrackerSteps({ dispute }: { dispute: Dispute }) {
  const { id, raisedOn, reference, result } = dispute;
  const today = todayInIndia();
  const { state, label, deadline, ombudsmanBy } = track(dispute, today);
  const [date, setDate] = useState(today);
  const [number, setNumber] = useState("");

  if (!raisedOn) {
    return (
      <>
        <p>Once you&apos;ve complained to CIBIL or the lender, enter the date here. They have 30 days from then to resolve it.</p>
        <div className="grid max-w-3xl gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium">
            Date you raised it
            <input type="date" value={date} max={today} onChange={(event) => setDate(event.target.value)} className={FIELD} />
          </label>
          <label className="text-sm font-medium">
            CIBIL or lender reference number (optional)
            <input value={number} onChange={(event) => setNumber(event.target.value)} className={FIELD} />
          </label>
        </div>
        <button disabled={!date || date > today} onClick={() => changeDispute(id, { raisedOn: date, reference: number.trim() || undefined })} className={PRIMARY}>
          Start the 30-day tracker
        </button>
      </>
    );
  }

  return (
    <>
      <p className="text-4xl font-bold tracking-tight">{label}</p>
      {!result && (
        <div aria-hidden className="h-2 max-w-xl overflow-hidden rounded-full bg-line">
          <div
            className={`h-full rounded-full ${state === "late" ? "bg-critical" : "bg-brand"}`}
            style={{ width: `${Math.min(100, (daysUntil(today, raisedOn) * 100) / RESOLVE_DAYS)}%` }}
          />
        </div>
      )}
      <p className="text-muted">
        You told us you raised this on {formatDate(raisedOn)}. The 30 days end on {formatDate(deadline!)}.
        {reference && ` Reference: ${reference}.`}
      </p>
      {state === "late" && (
        <>
          <p className="font-semibold">If you still have no result:</p>
          <Steps
            items={[
              "Write to the lender's or CIBIL's nodal officer with your reference number.",
              "Ask for compensation. RBI rules give ₹100 for each day after the 30 days, but not for complaints about how a score is calculated.",
              `You may then be able to complain to the RBI Ombudsman, for free. The time limit is ${formatDate(ombudsmanBy!)}, or 90 days after their last reply if that is later. Some credit report disputes aren't covered, so check first.`,
            ]}
          />
        </>
      )}
      {result === "corrected" && <p>Get a newer report to confirm the change. Keep the reply and your proof.</p>}
      {result === "not changed" && (
        <Steps
          items={[
            "Ask for the reasons in writing. RBI rules say a rejection must include them.",
            "If you have stronger proof, send it to the lender and raise the dispute again.",
            "If you still disagree, write to the lender's or CIBIL's nodal officer. You may then be able to go to the RBI Ombudsman within 90 days of their last reply.",
          ]}
        />
      )}
      <div className="flex flex-wrap items-center gap-3">
        {result ? (
          <button onClick={() => changeDispute(id, { result: undefined })} className={LINK}>Change the result</button>
        ) : (
          <>
            <button onClick={() => changeDispute(id, { result: "corrected" })} className={SECONDARY}>It was corrected</button>
            <button onClick={() => changeDispute(id, { result: "not changed" })} className={SECONDARY}>It wasn&apos;t changed</button>
            <button onClick={() => changeDispute(id, { raisedOn: undefined, reference: undefined })} className={LINK}>Change the date</button>
          </>
        )}
      </div>
    </>
  );
}
