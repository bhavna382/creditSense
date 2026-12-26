"use client";

import { useState } from "react";

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [message, setMessage] = useState("");
  return (
    <button
      onClick={() =>
        // Browsers block copying on plain http, which includes testing on a phone.
        Promise.resolve().then(() => navigator.clipboard.writeText(text)).then(() => setMessage("Copied"), () => setMessage("Couldn't copy"))
      }
      onBlur={() => setMessage("")}
      className="rounded-xl border border-line px-4 py-2.5 font-semibold text-brand hover:border-brand"
    >
      <span role="status">{message || label}</span>
    </button>
  );
}
