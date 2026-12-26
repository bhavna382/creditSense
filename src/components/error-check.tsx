"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ISSUES, nameOf, type Flag } from "@/lib/actions";
import { describeDispute } from "@/lib/disputes";
import { isSameFlag, openDispute, setFlags, type SavedReport } from "@/lib/store";
import { RaiseDispute } from "./raise-dispute";

const BUTTON = "flex-1 rounded-xl px-3 py-2.5 font-semibold whitespace-nowrap sm:px-5";
const PRIMARY = `${BUTTON} bg-brand text-white hover:bg-brand/90`;
const WHITE = `${BUTTON} bg-white text-brand hover:bg-white/60`;
const SOFT = `${BUTTON} bg-brand-soft text-brand hover:bg-brand/15`;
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
    <section id="error-check" aria-labelledby="error-check-title" className={`scroll-mt-4 rounded-2xl border px-5 py-4 md:px-8 ${flags ? "border-line bg-white" : "border-brand/30 bg-brand-soft"}`}>
      <div className="flex flex-col gap-x-8 gap-y-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 id="error-check-title" className="inline font-semibold">Does anything look wrong?</h2>{" "}
          {!flags && <p className="inline text-muted">Check this before you pay anything.</p>}
          {flags?.length === 0 && <p className="inline text-muted">You said everything looks right. You can still raise a dispute if you spot something.</p>}
        </div>
        <div className="flex shrink-0 gap-3">
          {!flags && <button onClick={() => setFlags(id, [])} className={PRIMARY}>It all looks right</button>}
          <button onClick={() => setRaising(true)} className={flags ? SOFT : WHITE}>Raise a dispute</button>
        </div>
      </div>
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
      {raising && <RaiseDispute report={report} onClose={() => setRaising(false)} />}
    </section>
  );
}
