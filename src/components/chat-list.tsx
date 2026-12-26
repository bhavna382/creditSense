"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { formatWhen } from "@/lib/format";
import { deleteChat, useSession, type Chat } from "@/lib/store";
import { Icon } from "./icons";

const isToday = ({ createdAt }: Chat) => new Date(createdAt).toDateString() === new Date().toDateString();

/** Every chat, newest first. `onOpen` lets the phone's slide-in list close itself. */
export function ChatList({ onOpen }: { onOpen?: () => void }) {
  const { id: openId } = useParams<{ id?: string }>();
  const router = useRouter();
  const chats = useSession()?.chats ?? [];
  const headingId = useId();
  const [confirming, setConfirming] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<string | null>(null);

  /** The open chat is deleted only after we have left it, so its "not in this browser" message never shows. */
  useEffect(() => {
    if (!leaving || leaving === openId) return;
    deleteChat(leaving);
    setLeaving(null);
  }, [leaving, openId]);

  function remove(id: string) {
    setConfirming(null);
    if (id !== openId) return deleteChat(id);
    const next = chats.find((chat) => chat.id !== id);
    setLeaving(id);
    router.replace(next ? `/chat/${next.id}` : "/chat");
  }

  const groups = [
    { name: "Today", items: chats.filter(isToday) },
    { name: "Earlier", items: chats.filter((chat) => !isToday(chat)) },
  ].filter(({ items }) => items.length > 0);

  return (
    <nav aria-label="Your chats" className="p-3">
      <Link href="/chat" onClick={onOpen} className="flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 font-semibold text-white hover:bg-brand/90">
        <Icon name="plus" />New chat
      </Link>
      {groups.length === 0 && <p className="px-3 pt-5 text-sm text-muted">No chats yet. Your questions and answers will be kept here.</p>}
      {groups.map(({ name, items }) => (
        <section key={name} aria-labelledby={`${headingId}-${name}`} className="pt-5">
          <p id={`${headingId}-${name}`} className="px-3 pb-1 text-sm font-medium text-muted">{name}</p>
          <ul className="space-y-0.5">
            {items.map(({ id, title, createdAt }) => {
              const active = id === openId;
              return (
                <li key={id} className={`group flex items-center rounded-xl transition-colors ${active ? "bg-brand-soft" : "hover:bg-canvas"}`}>
                  <Link href={`/chat/${id}`} onClick={onOpen} aria-current={active ? "page" : undefined} title={title} className="min-w-0 flex-1 rounded-xl py-2 pl-3">
                    <span className={`block truncate font-semibold ${active ? "text-brand" : ""}`}>{title}</span>
                    <span className="block text-sm text-muted">{formatWhen(createdAt).replace("Today, ", "")}</span>
                  </Link>
                  {confirming === id ? (
                    <button onClick={() => remove(id)} onBlur={() => setConfirming(null)} autoFocus className="p-3 text-sm font-semibold text-red-700">Delete?</button>
                  ) : (
                    <button
                      onClick={() => setConfirming(id)}
                      aria-label={`Delete chat: ${title}`}
                      className={`p-3 text-muted hover:text-red-700 ${active ? "" : "group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:hover)]:opacity-0"}`}
                    >
                      <Icon name="trash" className="size-[18px]" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </nav>
  );
}
