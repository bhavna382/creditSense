"use client";

import { useEffect, useRef } from "react";
import type { Action } from "@/lib/actions";
import { CopyButton } from "./copy-button";
import { ReminderForm } from "./reminder-form";

export function ActionDialog({ action, onDone, onClose }: { action: Action; onDone: () => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current!.open) dialog.current!.showModal();
  }, []);
  const { id, title, value, detail, accounts, steps } = action;

  return (
    <dialog
      ref={dialog}
      aria-labelledby="action-title"
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && dialog.current.close()}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl rounded-2xl bg-white text-ink backdrop:bg-ink/40"
    >
      <div className="space-y-5 p-6">
        <header className="flex items-start justify-between gap-4">
          <h2 id="action-title" className="text-xl font-semibold">{title}</h2>
          <button onClick={() => dialog.current!.close()} aria-label="Close" className="rounded-lg px-2 text-xl text-muted hover:text-ink">×</button>
        </header>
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
          <footer className="border-t border-line pt-4">
            <button
              onClick={() => {
                onDone();
                dialog.current!.close();
              }}
              className="rounded-xl border border-brand px-5 py-2.5 font-semibold text-brand hover:bg-brand-soft"
            >
              Mark as done
            </button>
            <p className="mt-2 text-sm text-muted">This tracks your progress. Your score can only change in a newer report.</p>
          </footer>
      </div>
    </dialog>
  );
}
