"use client";

import Link from "next/link";
import { useState } from "react";
import { formatWhen } from "@/lib/format";
import { deleteChat, useSession } from "@/lib/store";

export default function ChatsPage() {
  const chats = useSession()?.chats;
  const [confirming, setConfirming] = useState<string | null>(null);
  if (!chats) return null;

  return (
    <div className="rounded-2xl border border-line bg-white p-5 md:p-6">
      <h1 className="text-2xl font-bold tracking-tight">Chats</h1>
      {chats.length === 0 ? (
        <div className="mt-6">
          <h2 className="text-lg font-semibold">No chats yet</h2>
          <p className="mt-1 text-muted">Ask anything about your score, report, cards or loans, and find the answers here later.</p>
          <Link href="/chat" className="mt-4 inline-block font-semibold text-brand">Ask your first question →</Link>
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {chats.map(({ id, title, createdAt }) => (
            <li key={id} className="flex items-center gap-4">
              <Link href={`/chat/${id}`} className="min-w-0 flex-1 py-4 hover:text-brand">
                <span className="block truncate text-lg font-semibold">{title}</span>
                <span className="block text-muted">{formatWhen(createdAt)}</span>
              </Link>
              {confirming === id ? (
                <button onClick={() => deleteChat(id)} onBlur={() => setConfirming(null)} autoFocus className="py-3 font-semibold text-red-700">Delete?</button>
              ) : (
                <button onClick={() => setConfirming(id)} aria-label={`Delete chat: ${title}`} className="py-3 font-semibold text-muted hover:text-ink">Delete</button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
