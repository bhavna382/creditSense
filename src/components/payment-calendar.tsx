"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { track } from "@/lib/disputes";
import { formatDate, formatMonth, formatRupees, plural } from "@/lib/format";
import { addMonths, dateIn, daysUntil, nextOn, todayInIndia, weeksOf } from "@/lib/reminder";
import { removeDate, type Dispute, type PaymentDate } from "@/lib/store";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
type Kind = PaymentDate["kind"] | "dispute deadline";
type Deadline = { id: string; account: string; date: string };
/** Most important first. A day with several dates takes the first one's colour. */
const KINDS: Kind[] = ["due date", "dispute deadline", "statement date"];
const STYLE: Record<Kind, { label: string; day: string; tile: string }> = {
  "due date": { label: "Payment due", day: "bg-brand text-white", tile: "bg-brand-soft text-brand" },
  "dispute deadline": { label: "Dispute reply due", day: "bg-red-100 text-red-800 ring-1 ring-critical ring-inset", tile: "bg-red-100 text-red-800" },
  "statement date": { label: "Statement date", day: "bg-amber-100 text-amber-900 ring-1 ring-warning ring-inset", tile: "bg-amber-100 text-amber-900" },
};
const ARROW = "flex size-9 items-center justify-center rounded-lg text-muted hover:bg-canvas hover:text-ink disabled:opacity-30";

const daysLeft = (days: number) => (days === 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${plural(days, "day")}`);

function Month({ dates, deadlines, today }: { dates: PaymentDate[]; deadlines: Deadline[]; today: string }) {
  const thisMonth = today.slice(0, 7);
  const [month, setMonth] = useState(thisMonth);

  const marksOn = (date: string): { account: string; kind: Kind }[] =>
    [
      ...dates.filter((item) => date >= today && dateIn(month, item.day) === date),
      ...deadlines.filter((item) => item.date === date).map(({ account }) => ({ account, kind: "dispute deadline" as const })),
    ].sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind));

  return (
    <div>
      <div className="flex items-center justify-between">
        <h3 aria-live="polite" className="subheading">{formatMonth(month)}</h3>
        <div className="flex">
          <button aria-label="Previous month" disabled={month <= thisMonth} onClick={() => setMonth(addMonths(month, -1))} className={ARROW}><Icon name="chevron" className="size-5 rotate-90" /></button>
          <button aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))} className={ARROW}><Icon name="chevron" className="size-5 -rotate-90" /></button>
        </div>
      </div>
      <table className="mt-3 w-full table-fixed">
        <thead>
          <tr>
            {WEEKDAYS.map((name) => <th key={name} abbr={name} scope="col" className="pb-2 text-sm font-medium text-muted">{name.slice(0, 2)}</th>)}
          </tr>
        </thead>
        <tbody>
          {weeksOf(month).map((week, index) => (
            <tr key={index}>
              {week.map((date, day) => {
                const marks = date ? marksOn(date) : [];
                const colour = marks.length > 0 ? STYLE[marks[0].kind].day : date === today ? "bg-ink text-white" : "";
                return (
                  <td key={day} className="p-0.5 xl:py-1">
                    {date && (
                      <span
                        aria-current={date === today ? "date" : undefined}
                        title={marks.map(({ kind, account }) => `${STYLE[kind].label}: ${account}`).join("\n") || undefined}
                        className={`relative mx-auto flex size-9 items-center xl:size-10 justify-center rounded-full ${colour} ${colour && "font-semibold"} ${marks.length > 0 && date === today ? "outline-2 outline-offset-1 outline-ink" : ""}`}
                      >
                        {Number(date.slice(8))}
                        {marks.length > 1 && <span aria-hidden className="absolute -top-1 -right-1 size-4 rounded-full bg-ink text-center text-[11px] leading-4 text-white">{marks.length}</span>}
                        {marks.map(({ kind, account }) => <span key={kind + account} className="sr-only">, {STYLE[kind].label}: {account}</span>)}
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const ACTION = "text-sm font-semibold text-brand hover:underline";

function DateRow({ kind, account, date, today, note, children }: { kind: Kind; account: string; date: string; today: string; note?: string; children: React.ReactNode }) {
  const [day, month] = formatDate(date).split(" ");
  return (
    <li className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
      <p className={`flex size-12 shrink-0 flex-col items-center justify-center rounded-xl leading-tight ${STYLE[kind].tile}`}>
        <span className="text-lg font-bold">{day}</span>
        <span className="text-xs">{month}</span>
      </p>
      <div className="min-w-0 flex-1">
        <p className="font-semibold break-words">{account}</p>
        <p className="text-sm text-muted">{STYLE[kind].label}{note && ` · ${note}`}</p>
        {children}
      </div>
      <p className="shrink-0 text-sm font-semibold">{daysLeft(daysUntil(date, today))}</p>
    </li>
  );
}

export function PaymentCalendar({ dates, disputes }: { dates: PaymentDate[]; disputes: Dispute[] }) {
  const today = todayInIndia();
  const deadlines = disputes.flatMap(({ id, account, ...dispute }) => {
    const { state, deadline } = track(dispute, today);
    return state === "waiting" ? [{ id, account, date: deadline }] : [];
  });
  const rows = [
    ...dates.map((item) => ({
      date: nextOn(item.day, today),
      row: { kind: item.kind as Kind, account: item.account, note: item.kind !== "due date" ? undefined : item.emi ? `${formatRupees(item.emi)} EMI` : "Check your bill" },
      action: <button onClick={() => removeDate(item)} aria-label={`Remove ${item.kind} for ${item.account}`} className={ACTION}>Remove</button>,
    })),
    ...deadlines.map(({ id, account, date }) => ({
      date,
      row: { kind: "dispute deadline" as Kind, account, note: undefined },
      action: <Link href={`/home/disputes#${id}`} className={ACTION}>Open dispute</Link>,
    })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <section aria-labelledby="payments" className="rounded-2xl border border-line bg-white p-5 md:p-6">
      <h2 id="payments" className="heading">Upcoming dates</h2>
      <div className="mt-4 grid gap-x-8 gap-y-6 md:grid-cols-[20rem_minmax(0,1fr)] lg:grid-cols-[18rem_minmax(0,1fr)] xl:grid-cols-[21rem_minmax(0,1fr)]">
        <Month dates={dates} deadlines={deadlines} today={today} />
        {rows.length > 0 ? (
          <ul className="divide-y divide-line">
            {rows.map(({ date, row, action }) => <DateRow key={row.account + row.kind + date} {...row} date={date} today={today}>{action}</DateRow>)}
          </ul>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-xl bg-canvas p-6 text-center">
            <span className="flex size-11 items-center justify-center rounded-xl bg-brand-soft text-brand"><Icon name="calendar" /></span>
            <p className="mt-3 font-semibold">No dates yet</p>
            <p className="mt-1 text-sm text-balance text-muted">Add a due date for a loan or card, and it will show here.</p>
            <Link href="/home/accounts" className="mt-4 rounded-xl border border-line bg-white px-4 py-2 font-semibold text-brand hover:border-brand">Set a reminder</Link>
          </div>
        )}
      </div>
    </section>
  );
}
