"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AccountCard, CardButton } from "@/components/account-card";
import { ActionDialog } from "@/components/action-dialog";
import { NoReport } from "@/components/no-report";
import { autopayAction, isMarkedDone, nameOf, reminderAction } from "@/lib/actions";
import { isOpen } from "@/lib/analysis";
import { describeDispute } from "@/lib/disputes";
import { latestReport, openDispute, useSession } from "@/lib/store";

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
      <h1 className="page-title">Loans and cards</h1>
      {accounts.length === 0 ? (
        <p className="mt-2 text-muted">You don&apos;t have an active loan or card on this report.</p>
      ) : (
        <ul className="mt-5 space-y-3">
          {accounts.map((account) => {
            const name = nameOf(account);
            const flag = report.flags?.find(({ accountId }) => accountId === account.id);
            const disowned = report.flags?.some(({ accountId, issue }) => accountId === account.id && (issue === "unknown" || issue === "ownership"));
            const day = session.dates.find((date) => date.account === name && date.kind === "due date")?.day;
            const hasAutopay = isMarkedDone(autopayAction([account]), report.done);
            return (
              <AccountCard key={account.id} account={account} note={flag && "You said something is wrong with this account."}>
                {!disowned && (
                  <>
                    <CardButton icon="bell" done={Boolean(day)} label={day ? `Day ${day}: change the reminder for ${name}` : `Reminder for ${name}`} onClick={() => setOpened({ accountId: account.id, id: "reminders" })}>
                      {day ? `Day ${day}` : "Reminder"}
                    </CardButton>
                    <CardButton icon="repeat" done={hasAutopay} label={`Autopay for ${name}${hasAutopay ? ", set up" : ""}`} onClick={() => setOpened({ accountId: account.id, id: "autopay" })}>
                      Autopay
                    </CardButton>
                  </>
                )}
                {flag && (
                  <div className="col-span-2 grid">
                    <CardButton icon="flag" label={`View dispute for ${name}`} onClick={() => router.push(`/disputes/${openDispute(describeDispute(report.data, flag))}`)}>View dispute</CardButton>
                  </div>
                )}
              </AccountCard>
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
