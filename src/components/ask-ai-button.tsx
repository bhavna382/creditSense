"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ASK_BOX_ID } from "./ask-box";

/** Starts a new chat from anywhere. On the new chat page itself, it goes to the question box. */
export function AskAiButton({ className }: { className: string }) {
  const pathname = usePathname();
  return (
    <Link
      href="/chat"
      onClick={() => pathname === "/chat" && document.getElementById(ASK_BOX_ID)?.focus()}
      className={`z-10 rounded-full bg-brand px-5 py-3 font-semibold text-white shadow-lg ring-2 ring-white hover:bg-[#1a3798] ${className}`}
    >
      <span aria-hidden>✦ </span>Ask AI
    </Link>
  );
}
