"use client";

import { doneKeys, isInfo, isMarkedDone, type Action } from "@/lib/actions";
import { setDone, type SavedReport } from "@/lib/store";
import { Modal } from "./modal";
import { AutopayGuide } from "./autopay-guide";
import { ReminderForm } from "./reminder-form";

type Props = { report: SavedReport; action: Action; /** False hides the "Mark as done" button. */ trackable?: boolean; onClose: () => void };

export function ActionDialog({ report, action, trackable = true, onClose }: Props) {
  const { id, title, value, detail, accounts } = action;
  const isDone = isMarkedDone(action, report.done);

  return (
    <Modal title={title} onClose={onClose}>
      {(close) => (
        <>
          {value && <p className="text-4xl font-bold tracking-tight">{value}</p>}
          <p>{detail}</p>
          {isInfo(id) && (
            <ul className="divide-y divide-line border-y border-line">
              {accounts.map((account) => (
                <li key={account.id} className="flex justify-between gap-4 py-2">
                  <span>{account.name}</span>
                  {account.note && <span className="text-right font-semibold">{account.note}</span>}
                </li>
              ))}
            </ul>
          )}
          {id === "autopay" && <AutopayGuide report={report} action={action} onClose={close} />}
          {id === "reminders" && <ReminderForm accounts={accounts} />}
          {isInfo(id) && (
            <button
              onClick={() => {
                if (!isDone) setDone(report.id, [id], true);
                close();
              }}
              className="rounded-xl bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand/90"
            >
              Got it
            </button>
          )}
          {trackable && id === "reminders" && <footer className="border-t border-line pt-4">
            <button
              onClick={() => {
                setDone(report.id, isDone ? [id, ...doneKeys(action)] : doneKeys(action), !isDone);
                close();
              }}
              className="rounded-xl border border-brand px-5 py-2.5 font-semibold text-brand hover:bg-brand-soft"
            >
              {isDone ? "Undo: not done yet" : "Mark as done"}
            </button>
            <p className="mt-2 text-sm text-muted">This tracks your progress. Your score can only change in a newer report.</p>
          </footer>}
        </>
      )}
    </Modal>
  );
}
