"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSession } from "@/lib/store";

/** The Chats tab opens the newest chat, or a new one if there are none. */
export default function ChatsPage() {
  const router = useRouter();
  const chats = useSession()?.chats;
  const target = chats && (chats[0] ? `/chat/${chats[0].id}` : "/chat");

  useEffect(() => {
    if (target) router.replace(target);
  }, [target, router]);

  return null;
}
