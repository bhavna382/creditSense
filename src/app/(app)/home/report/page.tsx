"use client";

import { AnalysisView, Factor, Stats } from "@/components/analysis-view";
import { DataTable } from "@/components/data-table";
import { ErrorCheck } from "@/components/error-check";
import { NoReport } from "@/components/no-report";
import { nameOf } from "@/lib/actions";
import { formatDate, formatLender } from "@/lib/format";
import { accountDetails, enquiryTable, historyTable, sortAccounts } from "@/lib/full-report";
import { latestReport, useSession } from "@/lib/store";

export default function FullReportPage() {
  const session = useSession();
  if (!session) return null;
  const report = latestReport(session.reports);
  if (!report) return <NoReport />;
  const { data } = report;

  const about = (
    <p className="text-center text-muted">
      {formatLender(data.name)} · Report from {formatDate(data.date)} · Control number {data.controlNumber}
    </p>
  );
  if (data.accounts.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-white px-5 py-10 text-center">
        <h1 className="mb-2 text-2xl font-bold tracking-tight">Your report is empty</h1>
        <p className="mb-4">It has no loans or cards yet, so there is no score. This is not a bad score.</p>
        {about}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="sr-only">Full report</h1>
      <AnalysisView report={data} about={about}>
        <Factor title="Every loan and card">
          {sortAccounts(data.accounts).map((account) => (
            <section key={account.id} className="mt-6 border-t border-line pt-6 first-of-type:border-0 first-of-type:pt-0">
              <h4 className="flex flex-wrap items-center gap-3 text-lg font-semibold">
                {nameOf(account)}
                <span className={`rounded-full px-2.5 py-0.5 text-sm ${account.status === "Active" ? "bg-green-100 text-green-800" : "bg-canvas text-muted"}`}>{account.status}</span>
              </h4>
              <Stats small stats={accountDetails(account)} />
              {account.history.length > 0 && <DataTable caption={`Payment history of ${nameOf(account)}`} table={historyTable(account)} />}
            </section>
          ))}
        </Factor>
        <Factor title="Every enquiry">
          {data.enquiries.length ? <DataTable caption="Every enquiry" table={enquiryTable(data.enquiries)} /> : <p className="mt-3">No lender has checked this report.</p>}
        </Factor>
      </AnalysisView>
      <ErrorCheck report={report} />
    </div>
  );
}
