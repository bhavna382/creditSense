"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/icons";
import { useSession } from "@/lib/store";

/** `short` is the label on a phone. `inside` is where the tab's own pages live. */
const TABS: { href: string; label: string; short: string; icon: IconName; inside?: string }[] = [
  { href: "/home", label: "Dashboard", short: "Dashboard", icon: "dashboard", inside: "/toolkit" },
  { href: "/home/accounts", label: "Loans and cards", short: "Accounts", icon: "card" },
  { href: "/home/disputes", label: "Disputes", short: "Disputes", icon: "flag", inside: "/disputes" },
  { href: "/home/report", label: "Full report", short: "Report", icon: "report" },
  { href: "/home/chats", label: "Chats", short: "Chats", icon: "chat", inside: "/chat" },
];

function useTabs() {
  const pathname = usePathname();
  const openDisputes = useSession()?.disputes.filter(({ result }) => !result).length ?? 0;
  return TABS.map((tab) => {
    const exact = pathname === tab.href;
    const active = exact || Boolean(tab.inside && (pathname === tab.inside || pathname.startsWith(`${tab.inside}/`)));
    return {
      ...tab,
      active,
      current: exact ? ("page" as const) : active ? ("true" as const) : undefined,
      count: tab.href === "/home/disputes" ? openDisputes : 0,
    };
  });
}

/** Pills in the top bar, for tablets and laptops. */
export function TopTabs() {
  return (
    <nav aria-label="Main" className="hidden md:block">
      <ul className="flex gap-1">
        {useTabs().map(({ href, label, icon, active, current, count }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={current}
              className={`flex items-center gap-2 rounded-xl px-3 py-2 text-[15px] font-semibold whitespace-nowrap transition-colors ${active ? "bg-brand-soft text-brand" : "text-muted hover:bg-canvas hover:text-ink"}`}
            >
              <Icon name={icon} className="hidden size-[18px] lg:block" />
              {label}
              {count > 0 && <span className="rounded-full bg-amber-100 px-2 text-sm text-amber-900">{count}<span className="sr-only"> open</span></span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Bar at the bottom of the screen, for phones. */
export function BottomTabs() {
  return (
    <nav aria-label="Main" className="border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-5">
        {useTabs().map(({ href, short, icon, active, current, count }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={current}
              className={`flex flex-col items-center gap-0.5 pt-2 pb-1.5 text-xs font-semibold -outline-offset-2 ${active ? "text-brand" : "text-muted"}`}
            >
              <span className={`relative rounded-full px-3.5 py-1 transition-colors ${active ? "bg-brand-soft" : ""}`}>
                <Icon name={icon} />
                {count > 0 && <span className="absolute -top-1 right-0 min-w-5 rounded-full bg-amber-100 px-1 text-center text-xs leading-5 text-amber-900 ring-2 ring-white">{count}<span className="sr-only"> open</span></span>}
              </span>
              {short}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
