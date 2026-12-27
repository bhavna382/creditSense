"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ISSUES, nameOf, type Flag, type Issue } from "@/lib/actions";
import { describeDispute } from "@/lib/disputes";
import { addFlag, openDispute, type SavedReport } from "@/lib/store";
import { Modal } from "./modal";
import { OtherDispute } from "./other-dispute";

function Choice({ name, title, detail, checked, onChange }: { name: string; title: string; detail?: string; checked: boolean; onChange: () => void }) {
  return (
    <label className={`flex cursor-pointer gap-3 rounded-xl border p-3 ${checked ? "border-brand bg-brand-soft" : "border-line hover:border-brand"}`}>
      <input type="radio" name={name} checked={checked} onChange={onChange} className="mt-1 size-4 shrink-0 accent-brand" />
      <span>
        <span className="block font-semibold">{title}</span>
        {detail && <span className="block text-sm text-muted">{detail}</span>}
      </span>
    </label>
  );
}

/** Asks what is wrong and with which account (`start` fills in what is already known), saves it on the report, then opens the guide. */
export function RaiseDispute({ report: { id, data }, start, onClose }: { report: SavedReport; start?: Partial<Flag>; onClose: () => void }) {
  const router = useRouter();
  const [issue, setIssue] = useState(start?.issue);
  const [accountId, setAccountId] = useState(start?.accountId);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!issue || !accountId) return;
    const flag = { accountId, issue };
    addFlag(id, flag);
    router.push(`/disputes/${openDispute(describeDispute(data, flag))}`);
    onClose();
  }

  return (
    <Modal title="Raise a dispute" onClose={onClose}>
      {() => (
        <form onSubmit={submit} className="space-y-6">
          <fieldset>
            <legend className="mb-2 font-semibold">What is wrong?</legend>
            <div className="grid gap-2">
              {(Object.keys(ISSUES) as Issue[]).map((key) => (
                <Choice key={key} name="issue" {...ISSUES[key]} checked={issue === key} onChange={() => setIssue(key)} />
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 font-semibold">Which account?</legend>
            <div className="grid gap-2">
              {data.accounts.map((account) => (
                <Choice key={account.id} name="account" title={nameOf(account)} checked={accountId === account.id} onChange={() => setAccountId(account.id)} />
              ))}
            </div>
          </fieldset>
          <button
            disabled={!issue || !accountId}
            className="w-full rounded-xl bg-brand px-5 py-3 font-semibold text-white hover:bg-brand/90 disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
          >
            Open the dispute guide
          </button>
          <OtherDispute />
        </form>
      )}
    </Modal>
  );
}
