"use client";

import { useRouter } from "next/navigation";
import { Journey } from "@/components/journey";
import { NoReport } from "@/components/no-report";
import { PaymentCalendar } from "@/components/payment-calendar";
import { RefreshScore } from "@/components/refresh-score";
import { ScoreGauge } from "@/components/score-gauge";
import { formatDate, formatLender } from "@/lib/format";
import { startChat } from "@/lib/start";
import { deleteMyData, latestReport, useSession } from "@/lib/store";

const BOX = "rounded-2xl border border-line bg-white p-5 md:p-6";
const TOOLKIT = [
  ["EMI calculator", "See the monthly cost before you borrow."],
  ["Card finder", "Find a card that suits where you are now."],
  ["Credit basics", "What a score is, what helps and what to avoid."],
];

export default function DashboardPage() {
  const router = useRouter();
  const session = useSession();
  if (!session) return null;
  const { user, chats, reports, dates, disputes } = session;
  const report = latestReport(reports);
  const hasData = chats.length + reports.length + dates.length + disputes.length > 0;

  function remove() {
    if (window.confirm(`Delete all of ${user.name}'s chats, reports, dates and disputes from this browser? This can't be undone.`)) deleteMyData();
  }

  return (
    <div className="space-y-6">
      <h1 className="sr-only">Dashboard</h1>
      {report ? (
        <>
          <div className="grid gap-6 md:grid-cols-2">
            <section aria-label="Your score" className={`${BOX} text-center`}>
              {report.data.score === null ? (
                <div className="flex min-h-48 flex-col items-center justify-center">
                  <h2 className="text-3xl font-bold tracking-tight">No score yet</h2>
                  <p className="mt-2 text-muted">You need some credit history first. This is not a bad score, just an empty one.</p>
                </div>
              ) : (
                <ScoreGauge score={report.data.score} />
              )}
              <RefreshScore reports={reports} latest={report} />
            </section>
            <section aria-labelledby="profile" className={BOX}>
              <h2 id="profile" className="text-xl font-semibold">Profile</h2>
              <div className="mt-5 flex items-center gap-4">
                <span aria-hidden className="flex size-16 items-center justify-center rounded-full bg-brand-soft text-2xl font-bold text-brand">{user.name[0]}</span>
                <p className="text-2xl font-bold tracking-tight">{formatLender(report.data.name)}</p>
              </div>
              <dl className="mt-6 divide-y divide-line border-y border-line">
                {[
                  ["Mobile", report.data.profile?.phone],
                  ["PAN", report.data.profile?.pan],
                  ["Last report", formatDate(report.data.date)],
                ].map(([label, value]) => value && (
                  <div key={label} className="flex justify-between gap-4 py-3">
                    <dt className="text-muted">{label}</dt>
                    <dd className="font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-sm text-muted">We only receive the last four characters of your mobile number and PAN.</p>
            </section>
          </div>
          <Journey session={session} report={report} />
        </>
      ) : (
        <NoReport />
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
        <PaymentCalendar key={user.id} dates={dates} disputes={disputes} />
        <section aria-labelledby="toolkit" className={BOX}>
          <h2 id="toolkit" className="text-xl font-semibold">Toolkit</h2>
          <ul className="mt-3 divide-y divide-line">
            {TOOLKIT.map(([title, detail]) => (
              <li key={title} className="py-3">
                <p className="flex items-center justify-between gap-3 font-semibold">{title}<span className="rounded-full bg-canvas px-2.5 py-0.5 text-sm font-medium text-muted">Coming soon</span></p>
                <p className="text-muted">{detail}</p>
              </li>
            ))}
          </ul>
          {report?.data.score === null && (
            <button onClick={() => router.push(startChat("new"))} className="mt-3 font-semibold text-brand hover:underline">Start with the basics →</button>
          )}
        </section>
      </div>

      {hasData && (
        <section aria-labelledby="my-data" className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
          <div>
            <h2 id="my-data" className="font-semibold">Your data</h2>
            <p className="text-sm text-muted">Everything is kept only in this browser.</p>
          </div>
          <button onClick={remove} className="rounded-xl border border-line bg-white px-4 py-2 font-semibold text-red-700 hover:border-critical">Delete my data</button>
        </section>
      )}
    </div>
  );
}
