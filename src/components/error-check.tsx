"use client";

import { useState } from "react";
import { ISSUES, nameOf, type Flag, type Issue } from "@/lib/actions";
import { setFlags, type SavedReport } from "@/lib/store";
import { OtherDispute } from "./other-dispute";

const PRIMARY = "rounded-xl bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand/90 disabled:opacity-40";
const SECONDARY = "rounded-xl border border-line px-5 py-2.5 font-semibold hover:border-brand";
const LINK = "font-semibold text-brand hover:underline";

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

export function ErrorCheck({ report: { id, data, flags } }: { report: SavedReport }) {
  const [adding, setAdding] = useState(false);
  const [issue, setIssue] = useState<Issue>();
  const [accountId, setAccountId] = useState<string>();

  const isSame = (a: Flag, b: Flag) => a.accountId === b.accountId && a.issue === b.issue;
  const close = () => (setAdding(false), setIssue(undefined), setAccountId(undefined));

  function add() {
    const flag = { accountId: accountId!, issue: issue! };
    setFlags(id, [...(flags ?? []).filter((item) => !isSame(item, flag)), flag]);
    close();
  }

  function remove(flag: Flag) {
    const left = flags!.filter((item) => !isSame(item, flag));
    setFlags(id, left.length ? left : undefined);
  }

  return (
    <section aria-labelledby="error-check" className="rounded-2xl border border-line bg-white p-5">
      <h2 id="error-check" className="text-lg font-semibold">Does anything in this report look wrong?</h2>

      {adding ? (
        <div className="mt-4 space-y-5">
          <fieldset>
            <legend className="mb-2 font-medium">What is wrong?</legend>
            <div className="grid gap-3 md:grid-cols-2">
              {(Object.keys(ISSUES) as Issue[]).map((key) => (
                <Choice key={key} name="issue" {...ISSUES[key]} checked={issue === key} onChange={() => setIssue(key)} />
              ))}
            </div>
            <div className="mt-3"><OtherDispute /></div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 font-medium">Which account?</legend>
            <div className="grid gap-3 md:grid-cols-2">
              {data.accounts.map((account) => (
                <Choice key={account.id} name="account" title={nameOf(account)} checked={accountId === account.id} onChange={() => setAccountId(account.id)} />
              ))}
            </div>
          </fieldset>
          <div className="flex flex-wrap gap-3">
            <button disabled={!issue || !accountId} onClick={add} className={PRIMARY}>Save this problem</button>
            <button onClick={close} className={SECONDARY}>Cancel</button>
          </div>
        </div>
      ) : flags?.length ? (
        <>
          <ul className="mt-3 divide-y divide-line">
            {flags.map((flag) => (
              <li key={flag.accountId + flag.issue} className="flex items-center justify-between gap-4 py-2">
                <span>
                  <span className="font-semibold">{nameOf(data.accounts.find((account) => account.id === flag.accountId)!)}</span>
                  <span className="block text-sm text-muted">{ISSUES[flag.issue].title}</span>
                </span>
                <button onClick={() => remove(flag)} className={LINK}>Remove</button>
              </li>
            ))}
          </ul>
          <button onClick={() => setAdding(true)} className={`mt-3 ${LINK}`}>Add another problem</button>
        </>
      ) : flags ? (
        <p className="mt-1 text-muted">
          You said everything looks right.{" "}
          <button onClick={() => setFlags(id)} className={LINK}>Change my answer</button>
        </p>
      ) : (
        <>
          <p className="mt-1 text-muted">Check this first, so you don&apos;t pay for something that isn&apos;t yours.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button onClick={() => setFlags(id, [])} className={PRIMARY}>No, it all looks right</button>
            <button onClick={() => setAdding(true)} className={SECONDARY}>Yes, something is wrong</button>
          </div>
        </>
      )}
    </section>
  );
}
