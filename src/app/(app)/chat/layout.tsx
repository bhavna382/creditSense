"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef } from "react";
import { ChatList } from "@/components/chat-list";
import { Icon } from "@/components/icons";
import { useSession } from "@/lib/store";

const BAR_BUTTON = "flex size-11 shrink-0 items-center justify-center rounded-lg text-brand hover:bg-canvas";

/** The list stays beside the open chat. On a phone it slides in from the left instead. */
export default function ChatLayout({ children }: { children: React.ReactNode }) {
  const { id } = useParams<{ id?: string }>();
  const title = useSession()?.chats.find((chat) => chat.id === id)?.title ?? "New chat";
  const drawer = useRef<HTMLDivElement>(null);

  return (
    <div className="flex h-full flex-col md:flex-row">
      <aside className="hidden w-64 shrink-0 overflow-y-auto border-r border-line bg-white md:block lg:w-76">
        <ChatList />
      </aside>

      <div className="flex shrink-0 items-center gap-1 border-b border-line bg-white px-2 py-1 md:hidden">
        <button popoverTarget="chat-drawer" aria-label="Show all chats" className={BAR_BUTTON}><Icon name="menu" /></button>
        <p className="min-w-0 flex-1 truncate text-center font-semibold">{title}</p>
        <Link href="/chat" aria-label="New chat" className={BAR_BUTTON}><Icon name="plus" /></Link>
      </div>
      <div ref={drawer} id="chat-drawer" popover="auto" className="fixed inset-auto top-0 left-0 h-dvh max-h-none w-[82%] max-w-80 overflow-y-auto bg-white text-ink shadow-lg backdrop:bg-ink/40 md:hidden">
        <div className="flex items-center justify-between pt-3 pr-2 pl-6">
          <p className="heading">Chats</p>
          <button popoverTarget="chat-drawer" popoverTargetAction="hide" aria-label="Close" className="flex size-11 items-center justify-center rounded-lg text-muted hover:text-ink"><Icon name="close" /></button>
        </div>
        <ChatList onOpen={() => drawer.current?.hidePopover()} />
      </div>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">{children}</div>
    </div>
  );
}
