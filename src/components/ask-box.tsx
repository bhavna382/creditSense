"use client";

import { useEffect, useRef, useState } from "react";

const MAX_LENGTH = 1000;

export function AskBox({ onAsk, disabled = false, autoFocus, draft = "" }: { onAsk: (question: string) => void; disabled?: boolean; autoFocus?: boolean; /** Typed in for the user, who can change it. */ draft?: string }) {
  const [text, setText] = useState(draft);
  const box = useRef<HTMLTextAreaElement>(null);
  // Puts the cursor after the draft, ready to add to it.
  useEffect(() => box.current?.setSelectionRange(draft.length, draft.length), [draft]);
  const question = text.trim();

  function send() {
    if (!question || disabled) return;
    onAsk(question);
    setText("");
  }

  return (
    <form
      onSubmit={(event) => { event.preventDefault(); send(); }}
      className="flex items-end gap-2 rounded-2xl border border-line bg-white p-2 shadow-sm focus-within:border-brand"
    >
      <textarea
        ref={box}
        aria-label="Your question"
        value={text}
        rows={1}
        maxLength={MAX_LENGTH}
        autoFocus={autoFocus}
        placeholder="Type your question"
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          // Keyboards for Indian languages use Enter to pick a word, so that Enter must not send.
          if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
          event.preventDefault();
          send();
        }}
        className="field-sizing-content max-h-40 min-w-0 flex-1 resize-none bg-transparent px-3 py-2.5 outline-none"
      />
      <button disabled={!question || disabled} className="rounded-xl bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand/90 disabled:bg-line disabled:text-muted">
        Ask
      </button>
    </form>
  );
}
