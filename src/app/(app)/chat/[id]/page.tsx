"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AskAiButton } from "@/components/ask-ai-button";
import { AskBox } from "@/components/ask-box";
import { ChatButtons } from "@/components/chat-buttons";
import { ask } from "@/lib/ask";
import type { Session } from "@/lib/assistant";
import { addMessage, useSession, type Chat } from "@/lib/store";

function Conversation({ chat: { id, title, messages }, session }: { chat: Chat; session: Session }) {
  const [error, setError] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const unanswered = messages.at(-1)?.role === "user";
  const thinking = unanswered && !error;

  /** Also answers a question left waiting when the page was closed. */
  useEffect(() => {
    if (!thinking) return;
    let shown = true;
    ask(id).catch((problem: Error) => shown && setError(problem.message));
    return () => { shown = false; };
  }, [id, thinking]);

  // Braces matter: new browsers return a promise here, and React would call it as a cleanup.
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [messages.length, error]);

  function send(question: string) {
    setError(null);
    addMessage(id, { role: "user", text: question });
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 md:px-8">
      <h1 className="sr-only">{title}</h1>
      <div role="log" className="flex-1 space-y-6 pt-8 pb-20 leading-relaxed xl:pb-8">
        {messages.map(({ id: messageId, role, text, buttons }) =>
          role === "user" ? (
            <p key={messageId} className="ml-auto w-fit max-w-[85%] rounded-2xl bg-brand px-4 py-3 break-words whitespace-pre-line text-white">{text}</p>
          ) : (
            <div key={messageId} className="max-w-[95%] md:max-w-[85%]">
              <p className="w-fit rounded-2xl border border-line bg-white px-4 py-3 break-words whitespace-pre-line">{text}</p>
              {buttons && <ChatButtons buttons={buttons} session={session} />}
            </div>
          ),
        )}
        {thinking && <p className="w-fit animate-pulse rounded-2xl border border-line bg-white px-4 py-3 text-muted">Thinking…</p>}
        {unanswered && error && (
          <div role="alert" className="w-fit rounded-2xl border border-red-200 bg-red-50 px-4 py-3">
            <p>{error}</p>
            <button onClick={() => setError(null)} className="mt-2 font-semibold text-brand hover:underline">Try again</button>
          </div>
        )}
      </div>
      <div className="sticky bottom-0 bg-canvas pt-2 pb-4">
        <AskAiButton className="absolute right-0 bottom-full mb-2 xl:fixed xl:right-8 xl:bottom-6 xl:mb-0" />
        <AskBox onAsk={send} disabled={thinking} />
        <p className="mt-2 text-center text-xs text-muted">AI can make mistakes. Check important details in your report.</p>
      </div>
      <div ref={end} />
    </div>
  );
}

export default function ChatPage() {
  const { id } = useParams<{ id: string }>();
  const session = useSession();
  if (!session) return null;

  const chat = session.chats.find((item) => item.id === id);
  if (chat) return <Conversation key={id} chat={chat} session={session} />;
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center">
      <h1 className="text-xl font-semibold">This chat isn&apos;t in this browser</h1>
      <p className="mt-2 text-muted">It may have been deleted, or belong to another user or device.</p>
      <Link href="/chat" className="mt-4 inline-block font-semibold text-brand">Start a new chat</Link>
    </div>
  );
}
