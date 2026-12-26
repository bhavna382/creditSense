"use client";

import { useState } from "react";

export const ASK_BOX_ID = "question";
const MAX_LENGTH = 1000;

export function AskBox({ onAsk, disabled = false, autoFocus }: { onAsk: (question: string) => void; disabled?: boolean; autoFocus?: boolean }) {
  const [text, setText] = useState("");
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
        id={ASK_BOX_ID}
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
