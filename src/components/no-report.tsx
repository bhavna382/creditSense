"use client";

import { useRouter } from "next/navigation";
import { startChat } from "@/lib/start";

export function NoReport() {
  const router = useRouter();
  return (
    <section className="rounded-2xl border border-line bg-white p-6 md:p-8">
      <h2 className="text-2xl font-bold tracking-tight">Start with your credit report</h2>
      <p className="mt-2 text-muted">Your score, loans and next steps will show here once we have it.</p>
      <button onClick={() => router.push(startChat("report"))} className="mt-5 rounded-xl bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand/90">Fetch my report</button>
    </section>
  );
}
