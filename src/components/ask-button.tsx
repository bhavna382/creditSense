"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AI_NAME } from "@/lib/config";
import { Icon } from "./icons";
import { Robot } from "./robot";

/** How long the pop-up waits before each showing, and how long it stays, in milliseconds. */
const WAITS = [5_000, 60_000];
const STAY = 8_000;
const RETRY = 2_000;

/** How often it was shown this visit, and the day the user last closed it. */
const SHOWN_KEY = "ask-hint:shown";
const CLOSED_KEY = "ask-hint:closed";
const stopForThisVisit = () => sessionStorage.setItem(SHOWN_KEY, String(WAITS.length));

const HINTS: Record<string, string> = {
  "/home/report": "Confused by a term?",
  "/toolkit/cards": "Not sure which card?",
};

/** The floating button that opens the chat, with a small pop-up that shows now and then. */
export function AskButton({ open, onOpen }: { /** Null until the chat is first opened. */ open: boolean | null; onOpen: () => void }) {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const hint = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) return stopForThisVisit();
    let timer: number;
    const later = (run: () => void, wait: number) => { timer = window.setTimeout(run, wait); };

    function plan() {
      const wait = WAITS[Number(sessionStorage.getItem(SHOWN_KEY))];
      if (wait && localStorage.getItem(CLOSED_KEY) !== new Date().toDateString()) later(show, wait);
    }
    function show() {
      if (localStorage.getItem(CLOSED_KEY) === new Date().toDateString()) return;
      if (document.querySelector("dialog[open]")) return later(show, RETRY);
      sessionStorage.setItem(SHOWN_KEY, String(Number(sessionStorage.getItem(SHOWN_KEY)) + 1));
      setVisible(true);
      later(hide, STAY);
    }
    function hide() {
      // Don't take it away from someone who is about to use it.
      if (hint.current?.matches(":hover, :focus-within")) return later(hide, RETRY);
      setVisible(false);
      plan();
    }

    plan();
    return () => {
      clearTimeout(timer);
      setVisible(false);
    };
  }, [pathname, open]);

  if (open) return null;

  function close() {
    localStorage.setItem(CLOSED_KEY, new Date().toDateString());
    setVisible(false);
  }

  return (
    <div className="pointer-events-none fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-10 flex flex-col items-end gap-2 md:right-8 md:bottom-6">
      <div
        ref={hint}
        inert={!visible}
        className={`flex items-center rounded-xl rounded-br-sm border border-line bg-white pl-3 text-sm shadow-lg transition duration-300 motion-reduce:transition-none ${visible ? "pointer-events-auto" : "translate-y-2 opacity-0"}`}
      >
        <button onClick={onOpen} className="py-2">{HINTS[pathname] ?? "Have a doubt?"} <span className="font-semibold text-brand">Ask me</span></button>
        <button onClick={close} aria-label="Close" className="p-2 text-muted hover:text-ink"><Icon name="close" className="size-4" /></button>
      </div>
      <button
        onClick={onOpen}
        autoFocus={open === false} // Closing the chat brings the focus back here.
        aria-label={`Ask the ${AI_NAME}`}
        className="pointer-events-auto flex items-center gap-2 rounded-full bg-brand p-1.5 font-semibold text-white shadow-lg ring-2 ring-white hover:bg-[#1a3798] md:pr-4.5"
      >
        <Robot className={`size-9 ${visible ? "motion-safe:animate-wave" : ""}`} />
        <span className="max-md:hidden">{AI_NAME}</span>
      </button>
    </div>
  );
}
