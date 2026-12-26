"use client";

import { useState } from "react";
import Link from "next/link";
import { track } from "@/lib/disputes";
import { formatDate, formatMonth, formatRupees, plural } from "@/lib/format";
import { addMonths, dateIn, daysUntil, nextOn, todayInIndia, weeksOf } from "@/lib/reminder";
import { removeDate, type Dispute, type PaymentDate } from "@/lib/store";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
type Kind = PaymentDate["kind"] | "dispute deadline";
type Deadline = { id: string; account: string; date: string };
const STYLE: Record<Kind, { label: string; mark: string }> = {
  "due date": { label: "Payment due", mark: "bg-brand text-white" },
  "statement date": { label: "Statement date", mark: "bg-amber-100 text-amber-900 ring-1 ring-warning" },
  "dispute deadline": { label: "Dispute reply due", mark: "bg-red-100 text-red-800 ring-1 ring-critical" },
};
const ARROW = "rounded-lg border border-line px-3 py-1.5 font-semibold hover:border-brand disabled:opacity-30";

const daysLeft = (days: number) => (days === 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${plural(days, "day")}`);

function Month({ dates, deadlines, today }: { dates: PaymentDate[]; deadlines: Deadline[]; today: string }) {
  const thisMonth = today.slice(0, 7);
  const [month, setMonth] = useState(thisMonth);

  const marksOn = (date: string): { account: string; kind: Kind }[] => [
    ...dates.filter((item) => date >= today && dateIn(month, item.day) === date),
    ...deadlines.filter((item) => item.date === date).map(({ account }) => ({ account, kind: "dispute deadline" as const })),
  ];

  return (
    <div>
      <div className="flex items-center justify-between">
        <h3 aria-live="polite" className="text-lg font-semibold">{formatMonth(month)}</h3>
        <div className="flex gap-2">
          <button aria-label="Previous month" disabled={month <= thisMonth} onClick={() => setMonth(addMonths(month, -1))} className={ARROW}>‹</button>
          <button aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))} className={ARROW}>›</button>
        </div>
      </div>
      <table className="mt-3 w-full table-fixed">
        <thead>
          <tr>
            {WEEKDAYS.map((name) => <th key={name} abbr={name} scope="col" className="pb-2 text-sm font-medium text-muted">{name.slice(0, 3)}</th>)}
          </tr>
        </thead>
        <tbody>
          {weeksOf(month).map((week, index) => (
            <tr key={index}>
              {week.map((date, day) => (
                <td key={day} className="h-14 border border-line p-1 align-top md:h-20">
                  {date && (
                    <>
                      <span
                        aria-current={date === today ? "date" : undefined}
                        className={`flex size-6 items-center justify-center rounded-full text-sm ${date === today ? "bg-ink font-semibold text-white" : ""}`}
                      >
                        {Number(date.slice(8))}
                      </span>
                      {marksOn(date).map((item) => (
                        <span
                          key={item.account + item.kind}
                          title={`${STYLE[item.kind].label}: ${item.account}`}
                          className={`mt-1 block h-2 overflow-hidden rounded text-xs md:h-auto md:truncate md:px-1.5 md:py-0.5 ${STYLE[item.kind].mark}`}
                        >
                          <span className="sr-only">{STYLE[item.kind].label}: </span>
                          <span className="max-md:sr-only">{item.account}</span>
                        </span>
                      ))}
                    </>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
        {Object.values(STYLE).map(({ label, mark }) => (
          <li key={label} className="flex items-center gap-2"><span aria-hidden className={`h-2.5 w-5 rounded ${mark}`} />{label}</li>
        ))}
      </ul>
    </div>
  );
}

export function PaymentCalendar({ dates, disputes }: { dates: PaymentDate[]; disputes: Dispute[] }) {
  const today = todayInIndia();
  const deadlines = disputes.flatMap(({ id, account, ...dispute }) => {
    const { state, deadline } = track(dispute, today);
    return state === "waiting" ? [{ id, account, date: deadline! }] : [];
  });
  const upcoming = dates.map((item) => ({ ...item, next: nextOn(item.day, today) })).sort((a, b) => a.next.localeCompare(b.next));

  return (
    <section aria-labelledby="payments" className="rounded-2xl border border-line bg-white p-5 md:p-6">
      <h2 id="payments" className="text-xl font-semibold">Upcoming dates</h2>
      {dates.length === 0 && (
        <p className="mt-1 text-muted">No dates yet. In your report chat, open &quot;Get payment reminders&quot; and pick a due date. It will be marked here.</p>
      )}
      <div className="mt-5 grid gap-8 xl:grid-cols-[3fr_2fr]">
        <Month dates={dates} deadlines={deadlines} today={today} />
        {upcoming.length + deadlines.length > 0 && (
          <ul className="divide-y divide-line">
            {upcoming.map((item) => (
              <li key={item.account + item.kind} className="flex items-start justify-between gap-4 py-3">
                <div>
                  <p className="font-semibold">{item.account}</p>
                  <p className="text-sm text-muted">{STYLE[item.kind].label}: {formatDate(item.next)}</p>
                  <button onClick={() => removeDate(item)} aria-label={`Remove ${item.kind} for ${item.account}`} className="mt-1 text-sm font-semibold text-brand hover:underline">Remove</button>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-semibold">{daysLeft(daysUntil(item.next, today))}</p>
                  {item.kind === "due date" && <p className="text-sm text-muted">{item.emi ? `${formatRupees(item.emi)} EMI` : "Check your bill"}</p>}
                </div>
              </li>
            ))}
            {deadlines.map(({ id, account, date }) => (
              <li key={id} className="flex items-start justify-between gap-4 py-3">
                <div>
                  <p className="font-semibold">{account}</p>
                  <p className="text-sm text-muted">Dispute reply due: {formatDate(date)}</p>
                  <Link href={`/disputes/${id}`} className="mt-1 inline-block text-sm font-semibold text-brand hover:underline">Open dispute</Link>
                </div>
                <p className="shrink-0 font-semibold">{daysLeft(daysUntil(date, today))}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
