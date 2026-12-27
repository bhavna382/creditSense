"use client";

import { useEffect, useRef } from "react";

/** Closes with the × button, Escape or a click outside. `children` receives a function that closes it. */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: (close: () => void) => React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  useEffect(() => {
    if (!dialog.current!.open) dialog.current!.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="modal-title"
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && close()}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl rounded-2xl bg-white [scrollbar-color:var(--color-line)_transparent] [scrollbar-width:thin] text-ink backdrop:bg-ink/40"
    >
      <div className="space-y-5 p-6">
        <header className="flex items-start justify-between gap-4">
          <h2 id="modal-title" className="heading">{title}</h2>
          <button onClick={close} aria-label="Close" className="rounded-lg px-2 text-xl text-muted hover:text-ink">×</button>
        </header>
        {children(close)}
      </div>
    </dialog>
  );
}
