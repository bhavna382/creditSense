"use client";

import { useState } from "react";
import { draftEmail, GUIDES, mailLink, track } from "@/lib/disputes";
import { formatDate } from "@/lib/format";
import { todayInIndia } from "@/lib/reminder";
import { changeDispute, type Dispute } from "@/lib/store";
import { CopyButton } from "./copy-button";

const PRIMARY = "inline-block rounded-xl bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand/90 disabled:opacity-40";
const SECONDARY = "rounded-xl border border-line px-5 py-2.5 font-semibold hover:border-brand";
const LINK = "font-semibold text-brand hover:underline";
const FIELD = "mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2.5";

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
      <div className="mt-3 space-y-4 leading-relaxed">{children}</div>
    </section>
  );
}

export const Steps = ({ items }: { items: string[] }) => (
  <ol className="list-decimal space-y-2 pl-5">{items.map((item) => <li key={item}>{item}</li>)}</ol>
);

export function ProofList({ dispute: { id, issue, proof } }: { dispute: Dispute }) {
  return (
    <ul className="space-y-2">
      {GUIDES[issue].proof.map((item) => (
        <li key={item}>
          <label className="flex cursor-pointer gap-3">
            <input
              type="checkbox"
              checked={proof.includes(item)}
              onChange={(event) => changeDispute(id, { proof: event.target.checked ? [...proof, item] : proof.filter((other) => other !== item) })}
              className="mt-1 size-4 shrink-0 accent-brand"
            />
            {item}
          </label>
        </li>
      ))}
    </ul>
  );
}

export function EmailDraft({ dispute }: { dispute: Dispute }) {
  const { id, issue, lender, correction, email } = dispute;
  const ask = GUIDES[issue].ask!;
  const draft = draftEmail(dispute);
  const body = email ?? draft.body;

  return (
    <>
      <p>CIBIL can only change what the lender confirms, so it helps to write to {lender} as well.</p>
      <label className="block font-medium">
        {ask.label}
        <textarea value={correction} onChange={(event) => changeDispute(id, { correction: event.target.value })} placeholder={`For example: ${ask.example}`} rows={2} className={`${FIELD} font-normal`} />
      </label>
      <label className="block font-medium">
        Your email (click the text to edit it)
        <textarea value={body} onChange={(event) => changeDispute(id, { email: event.target.value })} rows={16} className="mt-2 block field-sizing-content w-full border-l-4 border-line bg-white py-1 pl-5 font-normal leading-relaxed focus:border-brand" />
      </label>
      {email !== undefined && (
        <p className="text-sm text-muted">
          You&apos;ve edited this email, so changes above no longer update it.{" "}
          <button onClick={() => changeDispute(id, { email: undefined })} className={LINK}>Start again from the template</button>
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <a href={mailLink(draft.subject, body)} className={PRIMARY}>Open in my email app</a>
        <CopyButton label="Copy email" text={`${draft.subject}\n\n${body}`} />
      </div>
      <p className="text-sm text-muted">
        Before you send it: add the grievance officer&apos;s address from {lender}&apos;s official website, fill in anything in [brackets], and attach your proof. We don&apos;t send anything for you.
      </p>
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
        <div className="grid gap-3 sm:grid-cols-2">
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
      <p className="text-xl font-semibold">{label}</p>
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
