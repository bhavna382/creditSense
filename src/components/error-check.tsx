"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ISSUES, nameOf, type Flag } from "@/lib/actions";
import { describeDispute } from "@/lib/disputes";
import { isSameFlag, openDispute, setFlags, type SavedReport } from "@/lib/store";
import { RaiseDispute } from "./raise-dispute";

const PRIMARY = "rounded-xl bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand/90";
const SECONDARY = "rounded-xl border border-line px-5 py-2.5 font-semibold hover:border-brand";
const LINK = "font-semibold text-brand hover:underline";

export function ErrorCheck({ report }: { report: SavedReport }) {
  const { id, data, flags } = report;
  const router = useRouter();
  const [raising, setRaising] = useState(false);

  function remove(flag: Flag) {
    const left = flags!.filter((item) => !isSameFlag(item, flag));
    setFlags(id, left.length ? left : undefined);
  }

  return (
    <section aria-labelledby="error-check" className="rounded-2xl border border-line bg-white p-5">
      <h2 id="error-check" className="text-lg font-semibold">Does anything in this report look wrong?</h2>
      {!flags && <p className="mt-1 text-muted">Check this first, so you don&apos;t pay for something that isn&apos;t yours.</p>}
      {flags?.length === 0 && <p className="mt-1 text-muted">You said everything looks right. You can still raise a dispute if you spot something.</p>}
      {flags && flags.length > 0 && (
        <ul className="mt-3 divide-y divide-line">
          {flags.map((flag) => (
            <li key={flag.accountId + flag.issue} className="flex items-center justify-between gap-4 py-2">
              <span>
                <span className="font-semibold">{nameOf(data.accounts.find((account) => account.id === flag.accountId)!)}</span>
                <span className="block text-sm text-muted">{ISSUES[flag.issue].title}</span>
              </span>
              <span className="flex shrink-0 flex-wrap justify-end gap-x-5">
                <button onClick={() => router.push(`/disputes/${openDispute(describeDispute(data, flag))}`)} className={LINK}>View dispute</button>
                <button onClick={() => remove(flag)} className={LINK}>Remove</button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        {!flags && <button onClick={() => setFlags(id, [])} className={PRIMARY}>No, it all looks right</button>}
        <button onClick={() => setRaising(true)} className={SECONDARY}>{flags ? "Raise a dispute" : "Yes, raise a dispute"}</button>
      </div>
      {raising && <RaiseDispute report={report} onClose={() => setRaising(false)} />}
    </section>
  );
}
