"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActionDialog } from "@/components/action-dialog";
import { NoReport } from "@/components/no-report";
import { autopayAction, isMarkedDone, nameOf, reminderAction } from "@/lib/actions";
import { isOpen } from "@/lib/analysis";
import { describeDispute } from "@/lib/disputes";
import { formatPercent, formatRupees } from "@/lib/format";
import type { Account } from "@/lib/report";
import { latestReport, openDispute, useSession } from "@/lib/store";

const BUTTON = "rounded-xl border border-line px-4 py-2 font-semibold text-brand hover:border-brand";

function figures(account: Account): [string, string][] {
  return [
    ["Balance", formatRupees(account.balance)],
    ["Overdue", formatRupees(account.overdue)],
    ...(account.creditLimit ? [["Limit used", formatPercent((account.balance * 100) / account.creditLimit)] as [string, string]] : []),
    ...(account.emi ? [["EMI a month", formatRupees(account.emi)] as [string, string]] : []),
  ];
}

export default function AccountsPage() {
  const router = useRouter();
  const session = useSession();
  const [opened, setOpened] = useState<{ accountId: string; id: "autopay" | "reminders" } | null>(null);
  if (!session) return null;
  const report = latestReport(session.reports);
  if (!report) return <NoReport />;

  const accounts = report.data.accounts.filter(isOpen).sort((a, b) => b.overdue - a.overdue || b.balance - a.balance);
  const openedAccount = accounts.find(({ id }) => id === opened?.accountId);

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Loans and cards</h1>
      {accounts.length === 0 ? (
        <p className="mt-2 text-muted">You don&apos;t have an active loan or card on this report.</p>
      ) : (
        <ul className="mt-5 grid gap-4 xl:grid-cols-2">
          {accounts.map((account) => {
            const flag = report.flags?.find(({ accountId }) => accountId === account.id);
            const disowned = report.flags?.some(({ accountId, issue }) => accountId === account.id && (issue === "unknown" || issue === "ownership"));
            const day = session.dates.find((date) => date.account === nameOf(account) && date.kind === "due date")?.day;
            const hasAutopay = isMarkedDone(autopayAction([account]), report.done);
            return (
              <li key={account.id} className="flex flex-col rounded-2xl border border-line bg-white p-5">
                <h2 className="text-lg font-semibold">{nameOf(account)}</h2>
                {flag && <p className="text-sm font-medium text-red-800">You said something is wrong with this account.</p>}
                <dl className="mt-3 mb-5 flex flex-wrap gap-x-8 gap-y-3">
                  {figures(account).map(([label, value]) => (
                    <div key={label} className="flex flex-col-reverse">
                      <dt className="text-sm text-muted">{label}</dt>
                      <dd className={`text-xl font-bold ${label === "Overdue" && account.overdue > 0 ? "text-red-700" : ""}`}>{value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-auto flex flex-wrap gap-3">
                  {!disowned && (
                    <>
                      <button onClick={() => setOpened({ accountId: account.id, id: "reminders" })} className={BUTTON}>{day ? `✓ Reminder set for day ${day}` : "Set reminder"}</button>
                      <button onClick={() => setOpened({ accountId: account.id, id: "autopay" })} className={BUTTON}>{hasAutopay ? "✓ Autopay set up" : "Set up autopay"}</button>
                    </>
                  )}
                  {flag && <button onClick={() => router.push(`/disputes/${openDispute(describeDispute(report.data, flag))}`)} className={BUTTON}>View dispute</button>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {opened && openedAccount && (
        <ActionDialog
          report={report}
          action={opened.id === "autopay" ? autopayAction([openedAccount]) : reminderAction([openedAccount])}
          trackable={opened.id === "autopay"}
          onClose={() => setOpened(null)}
        />
      )}
    </>
  );
}
