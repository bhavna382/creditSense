"use client";

import { useEffect, useRef, useState } from "react";
import { ask } from "@/lib/ask";
import { suggestQuestions } from "@/lib/assistant";
import { AI_NAME } from "@/lib/config";
import { askQuestion, clearChat, useSession } from "@/lib/store";
import { AskBox } from "./ask-box";
import { ChatButtons } from "./chat-buttons";
import { ConfirmButton } from "./confirm-button";
import { Icon } from "./icons";
import { Robot } from "./robot";

/** The same width as `md` in the styles. */
export const isPhone = () => !window.matchMedia("(min-width: 48rem)").matches;

const BUBBLE = "w-fit rounded-2xl px-4 py-3 break-words whitespace-pre-line";

/** Sits over the corner of the page, which stays usable. On a phone it fills the screen. */
export function ChatWindow({ draft, onClose, onLeave }: { /** A new `id` replaces what is in the question box. */ draft: { id: number; text: string }; onClose: () => void; onLeave: () => void }) {
  const session = useSession();
  const messages = session?.messages ?? [];
  const [error, setError] = useState<string | null>(null);
  const box = useRef<HTMLElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const last = messages.at(-1);
  const unanswered = last?.role === "user" ? last : undefined;
  const thinking = Boolean(unanswered) && !error;

  /** Also answers a question left waiting when the page was closed. */
  useEffect(() => {
    if (!unanswered || error) return;
    let shown = true;
    ask(unanswered).catch((problem: Error) => shown && setError(problem.message));
    return () => { shown = false; };
  }, [unanswered, error]);

  /** On a phone the question box isn't focused, because the keyboard would cover the suggestions. */
  useEffect(() => { if (isPhone()) box.current?.focus(); }, []);

  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [messages.length, error]);

  if (!session) return null;

  function send(question: string) {
    setError(null);
    askQuestion(question);
  }

  function clear() {
    setError(null);
    clearChat();
    box.current?.focus(); // The Clear chat button is gone now.
  }

  return (
    <section
      ref={box}
      tabIndex={-1}
      role="dialog"
      aria-labelledby="chat-title"
      // A pop-up opened from an answer closes itself with Escape.
      onKeyDown={(event) => event.key === "Escape" && !(event.target as Element).closest("dialog") && onClose()}
      className="fixed inset-0 z-20 outline-none flex flex-col overflow-hidden bg-canvas md:inset-auto md:right-8 md:bottom-6 md:h-[min(44rem,calc(100dvh-7rem))] md:w-[26rem] md:rounded-2xl md:border md:border-line md:shadow-2xl"
    >
      <header className="flex items-center gap-2.5 border-b border-line bg-white py-2 pr-2 pl-4">
        <Robot />
        <h2 id="chat-title" className="flex-1 text-lg font-bold">{AI_NAME}</h2>
        {messages.length > 0 && (
          <ConfirmButton
            label="Clear chat"
            className="rounded-lg px-3 py-2.5 text-sm font-semibold text-brand hover:bg-canvas"
            title="Clear this chat?"
            detail="Your questions and the answers will be deleted."
            confirm="Clear chat"
            onConfirm={clear}
          />
        )}
        <button onClick={onClose} aria-label="Close the chat" className="flex size-11 items-center justify-center rounded-lg text-muted hover:bg-canvas hover:text-ink"><Icon name="close" /></button>
      </header>

      <div ref={log} role="log" className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 [scrollbar-color:var(--color-line)_transparent] [scrollbar-width:thin]">
        {messages.length === 0 && (
          <>
            <p className="text-xl font-bold text-balance">Hi {session.user.name}, what would you like to know?</p>
            <p className="text-muted">Ask anything about your credit score, report, cards or loans.</p>
            <ul aria-label="Suggested questions" className="space-y-2">
              {suggestQuestions(session).map((question) => (
                <li key={question}>
                  <button onClick={() => send(question)} className="w-full rounded-xl border border-line bg-white px-4 py-3 text-left hover:border-brand hover:text-brand">{question}</button>
                </li>
              ))}
            </ul>
          </>
        )}
        {messages.map(({ id, role, text, buttons }) =>
          role === "user" ? (
            <p key={id} className={`${BUBBLE} ml-auto max-w-[85%] bg-brand text-white`}>{text}</p>
          ) : (
            <div key={id} className="max-w-[95%]">
              <span className="sr-only">{AI_NAME}:</span>
              <p className={`${BUBBLE} border border-line bg-white`}>{text}</p>
              {buttons && <ChatButtons buttons={buttons} session={session} onLeave={onLeave} />}
            </div>
          ),
        )}
        {thinking && <p className={`${BUBBLE} animate-pulse border border-line bg-white text-muted`}>Thinking…</p>}
        {unanswered && error && (
          <div role="alert" className={`${BUBBLE} border border-red-200 bg-red-50`}>
            <p>{error}</p>
            <button onClick={() => setError(null)} className="mt-2 font-semibold text-brand hover:underline">Try again</button>
          </div>
        )}
      </div>

      <div className="px-3 pt-1 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
        <AskBox key={draft.id} draft={draft.text} onAsk={send} disabled={thinking} autoFocus={!isPhone()} />
        <p className="mt-1.5 text-center text-xs text-muted">AI can make mistakes. Check important details in your report.</p>
      </div>
    </section>
  );
}
