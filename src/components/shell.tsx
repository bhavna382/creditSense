"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { APP_NAME } from "@/lib/config";
import { deleteChat, setSidebarCollapsed, signOut, useAppState, useSession } from "@/lib/store";

const PAGES = [
  { href: "/chat", label: "Chat" },
  { href: "/home", label: "Home" },
];

function PageLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex gap-1 rounded-xl bg-canvas p-1">
      {PAGES.map(({ href, label }) => {
        const active = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex-1 rounded-lg px-4 py-2 text-center text-sm font-semibold ${active ? "bg-white text-brand shadow-sm" : "text-muted hover:text-ink"}`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function ChatList({ onNavigate }: { onNavigate: () => void }) {
  const chats = useSession()?.chats;
  const pathname = usePathname();
  const router = useRouter();
  const [confirming, setConfirming] = useState<string | null>(null);

  function remove(id: string) {
    deleteChat(id);
    setConfirming(null);
    if (pathname === `/chat/${id}`) router.replace("/chat");
  }

  if (!chats) return null;
  if (chats.length === 0) return <p className="px-3 text-sm text-muted">Your chats will appear here.</p>;

  return (
    <ul className="space-y-1">
      {chats.map(({ id, title, createdAt }) => {
        const active = pathname === `/chat/${id}`;
        return (
          <li key={id} className={`flex items-center rounded-lg ${active ? "bg-brand-soft" : "hover:bg-canvas"}`}>
            <Link
              href={`/chat/${id}`}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className="min-w-0 flex-1 px-3 py-2"
            >
              <span className="block truncate text-sm font-medium">{title}</span>
              <span className="text-xs text-muted">
                {new Date(createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
              </span>
            </Link>
            {confirming === id ? (
              <button onClick={() => remove(id)} onBlur={() => setConfirming(null)} autoFocus className="px-3 py-3 text-xs font-semibold text-red-700">
                Delete?
              </button>
            ) : (
              <button onClick={() => setConfirming(id)} aria-label={`Delete chat: ${title}`} className="px-3 py-2 text-lg text-muted hover:text-ink">
                ×
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const state = useAppState();
  const session = useSession();
  const user = session?.user;
  const pathname = usePathname();
  const router = useRouter();
  const collapsed = state?.sidebarCollapsed ?? false;
  const signedOut = state !== null && !user;
  const close = () => setOpen(false);

  useEffect(() => {
    if (signedOut) router.replace("/");
  }, [signedOut, router]);

  /** On a phone this opens the drawer. On a desktop it shows or hides the sidebar. */
  function toggleSidebar(show: boolean) {
    setOpen(show);
    setSidebarCollapsed(!show);
  }

  if (!user) return null;

  return (
    <div className={`flex h-dvh flex-col ${collapsed ? "" : "md:flex-row"}`} onKeyDown={(event) => event.key === "Escape" && close()}>
      <header className={`flex items-center justify-between border-b border-line bg-white px-4 py-2 ${collapsed ? "" : "md:hidden"}`}>
        <button onClick={() => toggleSidebar(true)} aria-expanded={open} className="py-2 text-sm font-semibold">
          ☰ Chats
        </button>
        <PageLinks />
      </header>

      {open && <button aria-label="Close chats" onClick={close} className="fixed inset-0 z-10 bg-ink/40 md:hidden" />}

      <aside
        className={`${open ? "flex" : "hidden"} fixed inset-y-0 left-0 z-20 w-72 flex-col gap-4 border-r border-line bg-white p-4 ${collapsed ? "" : "md:static md:flex"}`}
      >
        <div className="flex items-center justify-between pl-1">
          <p className="text-lg font-bold tracking-tight">{APP_NAME}</p>
          <button
            onClick={() => toggleSidebar(false)}
            aria-label="Collapse sidebar"
            className="rounded-lg px-2.5 py-1 text-xl text-muted hover:bg-canvas hover:text-ink"
          >
            «
          </button>
        </div>
        <PageLinks onNavigate={close} />
        <Link href="/chat" onClick={close} className="rounded-xl bg-brand px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-brand/90">
          New chat
        </Link>
        <Link
          href="/disputes"
          onClick={close}
          aria-current={pathname.startsWith("/disputes") ? "page" : undefined}
          className={`flex justify-between rounded-lg px-3 py-2 text-sm font-semibold ${pathname.startsWith("/disputes") ? "bg-brand-soft" : "hover:bg-canvas"}`}
        >
          Disputes
          <span className="text-muted">{session!.disputes.filter(({ result }) => !result).length || ""}</span>
        </Link>
        <div className="-mx-1 flex-1 overflow-y-auto px-1">
          <ChatList onNavigate={close} />
        </div>
        <div className="flex items-center justify-between border-t border-line pt-3">
          <p>
            <span className="block text-sm font-semibold">{user.name}</span>
            <span className="text-xs text-muted">Demo user</span>
          </p>
          <button onClick={signOut} className="rounded-lg px-2 py-2 text-sm font-semibold text-brand hover:bg-canvas">
            Switch user
          </button>
        </div>
      </aside>

      <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
