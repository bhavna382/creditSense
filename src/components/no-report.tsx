"use client";

import { useState } from "react";
import { requestReport } from "@/lib/request-report";
import { saveFirstReport, useSession } from "@/lib/store";
import { ConsentTerms } from "./consent-terms";
import { Modal } from "./modal";

const PRIMARY = "rounded-xl bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand/90 disabled:opacity-60";

/** Asks for permission and fetches the report right here. The page then shows the score by itself. */
export function NoReport() {
  const userId = useSession()?.user.id;
  const [asking, setAsking] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "failed">("idle");

  async function fetchReport() {
    if (!userId) return;
    const consentAt = new Date().toISOString();
    setStatus("loading");
    try {
      saveFirstReport(userId, await requestReport(userId), consentAt);
    } catch (error) {
      console.error("Fetching the report failed", error);
      setStatus("failed");
    }
  }

  return (
    <section className="rounded-2xl border border-line bg-white p-6 md:p-8">
      <h2 className="text-2xl font-bold tracking-tight">See your credit score</h2>
      <p className="mt-2 text-muted">Fetch your credit report, and your score, loans and next step will show here.</p>
      <button disabled={status === "loading"} onClick={() => setAsking(true)} className={`mt-5 ${PRIMARY}`}>
        {status === "loading" ? "Fetching your report…" : "Fetch my report"}
      </button>
      <p role="status" className={status === "failed" ? "mt-3 text-red-700" : "sr-only"}>
        {status === "failed" ? "Something went wrong while fetching it. Nothing was saved. Please try again." : status === "loading" ? "Fetching your report" : ""}
      </p>
      {asking && (
        <Modal title="Can we fetch your CIBIL report?" onClose={() => setAsking(false)}>
          {(close) => (
            <>
              <ConsentTerms className="sm:grid-cols-2" />
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => {
                    close();
                    fetchReport();
                  }}
                  className={PRIMARY}
                >
                  I agree, fetch the report
                </button>
                <button onClick={close} className="rounded-xl px-4 py-2.5 font-semibold text-muted hover:text-ink">Not now</button>
              </div>
            </>
          )}
        </Modal>
      )}
    </section>
  );
}
