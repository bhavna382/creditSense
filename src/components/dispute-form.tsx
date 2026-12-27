"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { todayInIndia } from "@/lib/reminder";
import { addDispute } from "@/lib/store";

const FIELD = "mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2.5 text-base font-normal";

export function DisputeForm({ topics }: { topics: string[] }) {
  const router = useRouter();
  const today = todayInIndia();
  const [account, setAccount] = useState("");
  const [raisedOn, setRaisedOn] = useState(today);
  const [reference, setReference] = useState("");

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const id = addDispute({ account, raisedOn, reference: reference.trim() || undefined });
    setAccount("");
    setRaisedOn(today);
    setReference("");
    router.push(`/home/disputes#${id}`);
  }

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-xl bg-canvas p-4 sm:grid-cols-2">
      <label className="text-sm font-medium sm:col-span-2">
        What is it about?
        <select required value={account} onChange={(event) => setAccount(event.target.value)} className={FIELD}>
          <option value="" disabled>Choose one</option>
          {topics.map((topic) => <option key={topic}>{topic}</option>)}
        </select>
      </label>
      <label className="text-sm font-medium">
        Date you raised it
        <input required type="date" value={raisedOn} max={today} onChange={(event) => setRaisedOn(event.target.value)} className={FIELD} />
      </label>
      <label className="text-sm font-medium">
        Dispute ID from CIBIL (optional)
        <input value={reference} maxLength={50} onChange={(event) => setReference(event.target.value)} className={FIELD} />
      </label>
      <button className="rounded-xl bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand/90 sm:col-span-2 sm:justify-self-start">Start the countdown</button>
    </form>
  );
}
