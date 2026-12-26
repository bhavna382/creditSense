"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDate, plural } from "@/lib/format";
import { addDays } from "@/lib/reminder";
import type { CreditReport } from "@/lib/report";
import { requestReport } from "@/lib/request-report";
import { startChat } from "@/lib/start";
import { addReport, giveConsent, latestReport, useSession, type Chat, type SavedReport } from "@/lib/store";
import { ActionCard } from "./action-card";
import { AnalysisView } from "./analysis-view";
import { NextSteps } from "./next-steps";

const CONSENT = [
  ["What we fetch", "The score, accounts, payment history and enquiries."],
  ["What we use it for", "Explaining your report and suggesting what to fix."],
  ["What we leave out", "Your address, email and date of birth never reach this browser. We only get the last four characters of your PAN and phone number."],
  ["Where it is kept", "Only in this browser."],
];

function describe({ score, date, accounts, enquiries }: CreditReport): string {
  if (score === null) {
    return "You don't have a score yet, because there isn't enough recent credit history. That is not a bad score, just an empty one."; // R6
  }
  const active = accounts.filter((account) => account.status === "Active").length;
  return `Your report from ${formatDate(date)} is ready. It has ${plural(accounts.length, "account")} (${active} active) and ${plural(enquiries.length, "enquiry", "enquiries")}.`;
}

export function ReportIntake({ chat, report }: { chat: Chat; report?: SavedReport }) {
  const router = useRouter();
  const latest = latestReport(useSession()?.reports ?? []);
  const [status, setStatus] = useState<"idle" | "loading" | "failed">("idle");

  async function fetchReport() {
    setStatus("loading");
    try {
      const data = await requestReport(chat.userId, latest && addDays(latest.data.date, -1)); // Never older than the one they already have.
      addReport(chat.id, data, [{ role: "assistant", text: describe(data) }]);
    } catch (error) {
      console.error("Fetching the report failed", error);
      setStatus("failed");
    }
  }

  if (report) {
    return report.data.score === null ? (
      <div className="max-w-xl">
        <ActionCard
          title="Start building credit"
          detail="Learn what helps, what to avoid, and a safe first step."
          cta="Show me the basics"
          onClick={() => router.push(startChat("new"))}
        />
      </div>
    ) : (
      <>
        <AnalysisView report={report.data} />
        {report.id === latest?.id ? (
          <NextSteps report={report} />
        ) : (
          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="text-lg font-semibold">You&apos;ve fetched your report again since this chat</h2>
            <p className="mt-1 text-muted">Your next steps now come from the latest one, so you don&apos;t act on old numbers.</p>
            <Link href="/home" className="mt-3 inline-block font-semibold text-brand hover:underline">See your next step on Home →</Link>
          </section>
        )}
      </>
    );
  }

  if (status === "loading") {
    return (
      <p role="status" className="flex w-fit items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3">
        <span className="size-4 animate-spin rounded-full border-2 border-line border-t-brand motion-reduce:animate-none" />
        Fetching your CIBIL report…
      </p>
    );
  }

  const agreed = Boolean(chat.consentAt);
  return (
    <section aria-labelledby="consent" className="rounded-2xl border border-line bg-white p-5">
      <h2 id="consent" className="text-lg font-semibold">
        {agreed ? "We don't have your report yet" : "Can we fetch your CIBIL report?"}
      </h2>
      {agreed ? (
        <p role={status === "failed" ? "alert" : undefined} className="mt-1 text-muted">
          {status === "failed" ? "Something went wrong while fetching it. Nothing was saved. Please try again." : "The page was closed before it arrived. You can fetch it again."}
        </p>
      ) : (
        <dl className="mt-3 grid gap-x-8 gap-y-3 sm:grid-cols-2 xl:grid-cols-4">
          {CONSENT.map(([title, detail]) => (
            <div key={title}>
              <dt className="text-sm font-semibold">{title}</dt>
              <dd className="text-muted">{detail}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        <button
          onClick={() => {
            if (!agreed) giveConsent(chat.id);
            fetchReport();
          }}
          className="rounded-xl bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand/90"
        >
          {agreed ? "Try again" : "I agree, fetch the report"}
        </button>
        {!agreed && (
          <button onClick={() => router.push("/chat")} className="rounded-xl px-4 py-2.5 font-semibold text-muted hover:text-ink">
            Not now
          </button>
        )}
      </div>
    </section>
  );
}
