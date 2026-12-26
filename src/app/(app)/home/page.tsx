"use client";

import Link from "next/link";
import { PaymentCalendar } from "@/components/payment-calendar";
import { useSession } from "@/lib/store";

export default function HomePage() {
  const session = useSession();
  if (!session) return null;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 md:px-8">
      <h1 className="text-3xl font-bold tracking-tight">Home</h1>
      {session.reports.length === 0 && (
        <div className="rounded-2xl border border-line bg-white p-6">
          <h2 className="text-lg font-semibold">No report yet</h2>
          <p className="mt-1 text-muted">Your score, loans, disputes and progress will show here once you add a report.</p>
          <Link href="/chat" className="mt-4 inline-block font-semibold text-brand">Add a report →</Link>
        </div>
      )}
      <PaymentCalendar key={session.user.id} dates={session.dates} disputes={session.disputes} />
    </div>
  );
}
