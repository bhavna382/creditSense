"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { DemoUserId } from "@/lib/demo-users";
import { formatDate, plural } from "@/lib/format";
import type { CreditReport } from "@/lib/report";
import { startChat } from "@/lib/start";
import { addReport, giveConsent, type Chat, type SavedReport } from "@/lib/store";
import { ActionCard } from "./action-card";
import { AnalysisView } from "./analysis-view";
import { NextSteps } from "./next-steps";

const CONSENT = [
  ["What we fetch", "The score, accounts, payment history and enquiries."],
  ["What we use it for", "Explaining your report and suggesting what to fix."],
  ["What we leave out", "PAN, address, phone, email and date of birth never reach this browser."],
  ["Where it is kept", "Only in this browser."],
];

/** Long enough to see what is happening, since the demo report arrives instantly. */
const MIN_WAIT_MS = 1500;

async function requestReport(userId: DemoUserId): Promise<CreditReport> {
  const [response] = await Promise.all([
    fetch("/api/report", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId, consent: true }) }),
    new Promise((resolve) => setTimeout(resolve, MIN_WAIT_MS)),
  ]);
  const body = await response.json();
  if (!response.ok) throw new Error(body.error);
  return body;
}

function describe({ score, date, accounts, enquiries }: CreditReport): string {
  if (score === null) {
    return "You don't have a score yet, because there isn't enough recent credit history. That is not a bad score, just an empty one."; // R6
  }
  const active = accounts.filter((account) => account.status === "Active").length;
  return `Your report from ${formatDate(date)} is ready. It has ${plural(accounts.length, "account")} (${active} active) and ${plural(enquiries.length, "enquiry", "enquiries")}.`;
}

export function ReportIntake({ chat, report }: { chat: Chat; report?: SavedReport }) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "loading" | "failed">("idle");

  async function fetchReport() {
    setStatus("loading");
    try {
      const data = await requestReport(chat.userId);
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
        <NextSteps report={report} />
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
