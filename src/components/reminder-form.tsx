"use client";

import { useState } from "react";
import type { Action } from "@/lib/actions";
import { APP_NAME } from "@/lib/config";
import { formatDate } from "@/lib/format";
import { calendarLink, planReminder, todayInIndia } from "@/lib/reminder";
import { saveDate, useSession, type PaymentDate } from "@/lib/store";

const FIELD = "mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2.5";
const DAYS = Array.from({ length: 31 }, (_, index) => index + 1);

export function ReminderForm({ accounts, dateName }: { accounts: Action["accounts"]; dateName: PaymentDate["kind"] }) {
  const [accountId, setAccountId] = useState(accounts[0].id);
  const { name, emi } = accounts.find(({ id }) => id === accountId)!;
  const day = useSession()?.dates.find((date) => date.account === name && date.kind === dateName)?.day ?? 0;
  const plan = day ? planReminder(day, todayInIndia()) : null;

  return (
    <div className="rounded-xl bg-canvas p-4">
      <p className="font-semibold">Remind me before my {dateName}</p>
      <p className="text-sm text-muted">Your report doesn&apos;t include this date. You can find it on your bill or in your lender&apos;s app.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium">
          Account
          <select value={accountId} onChange={(event) => setAccountId(event.target.value)} className={FIELD}>
            {accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">
          Day of the month
          <select value={day} onChange={(event) => saveDate({ account: name, kind: dateName, day: Number(event.target.value), emi })} className={FIELD}>
            <option value={0} disabled>Choose a day</option>
            {DAYS.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
      </div>
      {plan && (
        <div className="mt-4">
          <p role="status" className="mb-2 font-semibold text-green-800">✓ Added to your Home calendar</p>
          <p>
            For an alert, add it to Google Calendar too. First reminder: <strong>{formatDate(plan.first)}</strong>, then every month.
            {plan.missesNext && ` Your next ${dateName}, ${formatDate(plan.nextDate)}, comes before that, so don't wait for the reminder this time.`}
          </p>
          <a
            href={calendarLink(`Pay ${name}`, `Your ${dateName} is day ${day} of the month. Added from ${APP_NAME}.`, plan.first)}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-block rounded-xl bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand/90"
          >
            Open in Google Calendar
          </a>
          <p className="mt-2 text-sm text-muted">Google Calendar opens with this filled in. Check that it repeats monthly, then press Save.</p>
        </div>
      )}
    </div>
  );
}
