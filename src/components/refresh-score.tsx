"use client";

import { useState } from "react";
import { plural } from "@/lib/format";
import { requestReport } from "@/lib/request-report";
import { latestReport, refreshReport, type SavedReport } from "@/lib/store";

/** The change since the report before this one. We never say what caused it, because CIBIL doesn't publish its formula. */
function describeChange(reports: SavedReport[], latest: SavedReport) {
  const before = latestReport(reports.filter(({ data }) => data.date < latest.data.date))?.data.score;
  const now = latest.data.score;
  if (!before || !now) return null;
  const points = now - before;
  const change = points === 0 ? "the same as" : `${points > 0 ? "up" : "down"} ${plural(Math.abs(points), "point")} since`;
  return { numbers: `${before} → ${now}`, text: `${change} your last report` };
}

export function RefreshScore({ reports, latest }: { reports: SavedReport[]; latest: SavedReport }) {
  const [status, setStatus] = useState<"idle" | "loading" | "failed" | "same">("idle");
  const change = describeChange(reports, latest);

  async function refresh() {
    setStatus("loading");
    try {
      const data = await requestReport(latest.userId, latest.data.date);
      const isNew = data.date > latest.data.date;
      if (isNew) refreshReport(latest.userId, data);
      setStatus(isNew ? "idle" : "same");
    } catch (error) {
      console.error("Refreshing the score failed", error);
      setStatus("failed");
    }
  }

  return (
    <div className="mt-3">
      {change && (
        <p className="mb-4">
          <strong className="text-lg">{change.numbers}</strong>, {change.text} <span className="text-muted">(demo data)</span>
        </p>
      )}
      <button onClick={refresh} disabled={status === "loading"} className="rounded-xl bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand/90 disabled:opacity-60">
        {status === "loading" ? "Checking…" : "Refresh score"}
      </button>
      <p role="status" className="mt-2 text-sm text-muted">
        {status === "same" ? "This is already your newest report." : status === "failed" ? "We couldn't get a newer report. Nothing was changed. Please try again." : "Fetches a newer report, with the permission you gave earlier."}
      </p>
    </div>
  );
}
