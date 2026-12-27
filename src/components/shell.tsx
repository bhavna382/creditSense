"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AskAiContext } from "@/components/ask-ai";
import { AskButton } from "@/components/ask-button";
import { ChatWindow, isPhone } from "@/components/chat-window";
import { Icon } from "@/components/icons";
import { BottomTabs, TopTabs } from "@/components/nav-tabs";
import { APP_NAME } from "@/lib/config";
import { signOut, useAppState, useSession } from "@/lib/store";

export function Shell({ children }: { children: React.ReactNode }) {
  const state = useAppState();
  const user = useSession()?.user;
  const router = useRouter();
  const pathname = usePathname();
  const [chatOpen, setChatOpen] = useState<boolean | null>(null);
  const [draft, setDraft] = useState({ id: 0, text: "" });
  const signedOut = state !== null && !user;

  useEffect(() => {
    if (signedOut) router.replace("/");
  }, [signedOut, router]);

  function openChat(text = "") {
    setDraft(({ id }) => ({ id: id + 1, text }));
    setChatOpen(true);
  }

  /** The chat fills a phone, so it makes way for the page it led to. */
  const makeWay = () => { if (isPhone()) setChatOpen((open) => open && false); };
  useEffect(makeWay, [pathname]);

  if (!user) return null;

  return (
    <AskAiContext value={openChat}>
      {/* Hidden behind the chat on a phone, so the keyboard and screen readers skip it. */}
      <div className={`flex h-dvh flex-col ${chatOpen ? "max-md:invisible" : ""}`}>
        <header className="border-b border-line bg-white">
          <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 md:h-16 md:px-8">
            <Link href="/home" className="flex items-center gap-2.5 text-lg font-bold tracking-tight whitespace-nowrap">
              <span className="flex size-8 items-center justify-center rounded-lg bg-brand text-white"><Icon name="gauge" /></span>
              {/* Tablets have no room for the name beside the tabs. */}
              <span className="md:sr-only lg:not-sr-only">{APP_NAME}</span>
            </Link>
            <TopTabs />
            <button popoverTarget="user-menu" aria-label={`Account menu for ${user.name}`} className="flex items-center gap-1 rounded-full p-1 text-muted hover:bg-canvas hover:text-ink">
              <span aria-hidden className="flex size-9 items-center justify-center rounded-full bg-brand-soft font-bold text-brand">{user.name[0]}</span>
              <Icon name="chevron" className="size-4" />
            </button>
            <div id="user-menu" popover="auto" className="fixed inset-auto top-15 right-4 w-56 rounded-2xl border border-line bg-white p-2 text-ink shadow-lg md:top-17 md:right-8 min-[80rem]:right-[calc((100vw-80rem)/2+2rem)]">
              <p className="border-b border-line px-3 pt-1 pb-3">
                <span className="block text-sm text-muted">Signed in as</span>
                <span className="font-semibold">{user.name}</span>
              </p>
              <button onClick={signOut} className="mt-2 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 font-semibold hover:bg-canvas">
                <Icon name="swap" className="size-[18px] text-muted" />Switch user
              </button>
            </div>
          </div>
        </header>
        <main className="relative min-h-0 flex-1 overflow-y-auto">{children}</main>
        <AskButton open={chatOpen} onOpen={() => openChat()} />
        <BottomTabs />
      </div>
      {chatOpen && <ChatWindow draft={draft} onClose={() => setChatOpen(false)} onLeave={makeWay} />}
    </AskAiContext>
  );
}
