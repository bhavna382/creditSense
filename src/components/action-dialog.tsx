"use client";

import { doneKeys, isMarkedDone, type Action } from "@/lib/actions";
import { setDone, type SavedReport } from "@/lib/store";
import { CopyButton } from "./copy-button";
import { Modal } from "./modal";
import { ReminderForm } from "./reminder-form";

type Props = { report: SavedReport; action: Action; /** False hides the "Mark as done" button. */ trackable?: boolean; onClose: () => void };

export function ActionDialog({ report, action, trackable = true, onClose }: Props) {
  const { id, title, value, detail, accounts, steps } = action;
  const isDone = isMarkedDone(action, report.done);

  return (
    <Modal title={title} onClose={onClose}>
      {(close) => (
        <>
          {value && (
            <div className="flex flex-wrap items-center gap-4">
              <p className="text-4xl font-bold tracking-tight">{value}</p>
              {id === "overdue" && accounts.length === 1 && <CopyButton label="Copy amount" text={value.replace(/\D/g, "")} />}
            </div>
          )}
          <p>{detail}</p>
          {id !== "reminders" && (
            <ul className="divide-y divide-line border-y border-line">
              {accounts.map((account) => (
                <li key={account.id} className="flex justify-between gap-4 py-2">
                  <span>{account.name}</span>
                  {account.note && <span className="text-right font-semibold">{account.note}</span>}
                </li>
              ))}
            </ul>
          )}
          {steps.length > 0 && (
            <ol className="list-decimal space-y-2 pl-5">
              {steps.map((step) => <li key={step}>{step}</li>)}
            </ol>
          )}
          {id === "reminders" && <ReminderForm accounts={accounts} dateName="due date" />}
          {id === "utilisation" && <ReminderForm accounts={accounts} dateName="statement date" />}
          {trackable && <footer className="border-t border-line pt-4">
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
