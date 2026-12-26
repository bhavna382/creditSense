"use client";

import Link from "next/link";
import { DisputeBadge } from "@/components/dispute-badge";
import { ISSUES } from "@/lib/actions";
import { disputeCode, useSession } from "@/lib/store";

export default function DisputesPage() {
  const disputes = useSession()?.disputes;
  if (!disputes) return null;

  return (
    <div className="min-h-full bg-white">
      <div className="mx-auto max-w-4xl px-5 py-10 md:px-10">
        <h1 className="text-3xl font-bold tracking-tight">Disputes</h1>
        {disputes.length === 0 ? (
          <div className="mt-6">
            <h2 className="text-lg font-semibold">No disputes</h2>
            <p className="mt-1 text-muted">If something in your report is wrong, say so below the analysis in your report chat. The guide will open here.</p>
            <Link href="/chat" className="mt-4 inline-block font-semibold text-brand">Go to chat →</Link>
          </div>
        ) : (
          <ul className="mt-6 divide-y divide-line border-y border-line">
            {disputes.map((dispute) => (
              <li key={dispute.id}>
                <Link href={`/disputes/${dispute.id}`} className="flex flex-wrap items-center justify-between gap-3 py-4 hover:text-brand">
                  <span>
                    <span className="block text-lg font-semibold">{ISSUES[dispute.issue].title}</span>
                    <span className="block text-muted">{dispute.account} · {disputeCode(dispute.id)}</span>
                  </span>
                  <DisputeBadge dispute={dispute} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
