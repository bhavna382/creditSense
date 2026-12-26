"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useSession } from "@/lib/store";

const TABS = [
  { href: "/home", label: "Dashboard" },
  { href: "/home/accounts", label: "Loans and cards" },
  { href: "/home/disputes", label: "Disputes" },
  { href: "/home/report", label: "Full report" },
  { href: "/home/chats", label: "Chats" },
];

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const openDisputes = useSession()?.disputes.filter(({ result }) => !result).length;
  const list = useRef<HTMLUListElement>(null);

  /** On a phone the tabs slide sideways, so the current one is brought into view. */
  useEffect(() => { list.current?.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" }); }, [pathname]);

  return (
    <>
      <nav aria-label="Home" className="sticky top-0 z-[5] overflow-x-auto border-b [scrollbar-width:none] border-line bg-white">
        <ul ref={list} className="mx-auto flex w-max gap-6 px-4 md:w-full md:max-w-7xl md:px-8">
          {TABS.map(({ href, label }) => {
            const active = pathname === href;
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2 border-b-2 py-3.5 font-semibold whitespace-nowrap ${active ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink"}`}
                >
                  {label}
                  {href === "/home/disputes" && Boolean(openDisputes) && (
                    <span className="rounded-full bg-amber-100 px-2 text-sm text-amber-900">{openDisputes}<span className="sr-only"> open</span></span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="mx-auto max-w-7xl px-4 pt-6 pb-24 md:px-8">{children}</div>
    </>
  );
}
