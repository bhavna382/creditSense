"use client";

import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { Journey } from "@/components/journey";
import { NoReport } from "@/components/no-report";
import { PaymentCalendar } from "@/components/payment-calendar";
import { RefreshScore } from "@/components/refresh-score";
import { ScoreGauge } from "@/components/score-gauge";
import { formatDate, formatLender } from "@/lib/format";
import { deleteMyData, latestReport, useSession } from "@/lib/store";

const BOX = "rounded-2xl border border-line bg-white p-5 md:p-6";
const TOOLKIT: { title: string; detail: string; href: string; icon: IconName }[] = [
  { title: "EMI calculator", detail: "See the monthly cost", href: "/toolkit/emi", icon: "calculator" },
  { title: "Loan types", detail: "Know which one fits", href: "/toolkit/loans", icon: "bank" },
  { title: "Card finder", detail: "Find a card for you", href: "/toolkit/cards", icon: "card" },
  { title: "Credit basics", detail: "Learn how scores work", href: "/toolkit/basics", icon: "book" },
];

export default function DashboardPage() {
  const session = useSession();
  if (!session) return null;
  const { user, messages, reports, dates, disputes } = session;
  const report = latestReport(reports);
  const hasData = messages.length + reports.length + dates.length + disputes.length > 0;

  function remove() {
    if (window.confirm(`Delete all of ${user.name}'s report, chat, dates and disputes from this browser? This can't be undone.`)) deleteMyData();
  }

  return (
    <div className="space-y-6">
      <h1 className="sr-only">Dashboard</h1>
      {report ? (
        <>
          <div className="grid gap-6 md:grid-cols-2">
            <section aria-label="Your score" className={`${BOX} flex flex-col justify-center gap-4 text-center`}>
              {report.data.score === null ? (
                <div className="flex min-h-48 flex-col items-center justify-center">
                  <h2 className="heading">No score yet</h2>
                  <p className="mt-2 text-muted">You need some credit history first. This is not a bad score, just an empty one.</p>
                </div>
              ) : (
                <ScoreGauge score={report.data.score} />
              )}
              <RefreshScore reports={reports} latest={report} />
            </section>
            <section aria-labelledby="profile" className={`${BOX} flex flex-col`}>
              <h2 id="profile" className="heading">Profile</h2>
              <div className="mt-5 flex items-center gap-4">
                <span aria-hidden className="flex size-18 shrink-0 items-center justify-center rounded-full bg-brand text-3xl font-bold text-white">{user.name[0]}</span>
                <div className="min-w-0">
                  <p className="text-3xl leading-tight font-bold tracking-tight break-words">{formatLender(report.data.name)}</p>
                  <p className="text-sm text-muted">As shown on your credit report</p>
                </div>
              </div>
              <dl className="mt-5 flex flex-1 flex-col divide-y divide-line border-t border-line">
                {([
                  ["phone", "Mobile", report.data.profile?.phone],
                  ["id", "PAN", report.data.profile?.pan],
                  ["calendar", "Last report", formatDate(report.data.date)],
                ] as const).map(([icon, label, value]) => value && (
                  <div key={label} className="flex flex-1 items-center gap-3 py-3">
                    <dt className="flex flex-1 items-center gap-3 text-muted">
                      <span className="flex size-10 items-center justify-center rounded-lg bg-brand-soft text-brand"><Icon name={icon} /></span>
                      {label}
                    </dt>
                    <dd className="font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-2 flex items-start gap-2 rounded-xl bg-canvas px-4 py-3 text-sm text-muted">
                <Icon name="lock" className="mt-0.5 size-4" />
                We only receive the last four characters of your mobile number and PAN.
              </p>
            </section>
          </div>
          <Journey session={session} report={report} />
        </>
      ) : (
        <NoReport />
      )}

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <PaymentCalendar key={user.id} dates={dates} disputes={disputes} />
        <section aria-labelledby="toolkit" className={`${BOX} flex flex-col`}>
          <h2 id="toolkit" className="heading">Toolkit</h2>
          <ul className="mt-4 grid max-h-96 flex-1 auto-rows-fr grid-cols-2 gap-3">
            {TOOLKIT.map(({ title, detail, href, icon }) => (
              <li key={href}>
                <Link href={href} className="group block h-full rounded-xl border border-line bg-canvas p-4 transition-colors hover:border-brand hover:bg-white">
                  <span className="flex size-10 items-center justify-center rounded-lg bg-brand-soft text-brand transition-colors group-hover:bg-brand group-hover:text-white"><Icon name={icon} /></span>
                  <span className="mt-3 block leading-snug font-semibold">{title}</span>
                  <span className="mt-1 block text-sm leading-snug text-muted">{detail}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {hasData && (
        <section aria-labelledby="my-data" className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
          <div>
            <h2 id="my-data" className="subheading">Your data</h2>
            <p className="text-sm text-muted">Everything is kept only in this browser.</p>
          </div>
          <button onClick={remove} className="rounded-xl border border-line bg-white px-4 py-2 font-semibold text-red-700 hover:border-critical">Delete my data</button>
        </section>
      )}
    </div>
  );
}
