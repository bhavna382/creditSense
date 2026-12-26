"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { APP_NAME } from "@/lib/config";
import { signOut, useAppState, useSession } from "@/lib/store";
import { AskAiButton } from "./ask-ai-button";

export function Shell({ children }: { children: React.ReactNode }) {
  const state = useAppState();
  const user = useSession()?.user;
  const router = useRouter();
  const pathname = usePathname();
  const signedOut = state !== null && !user;

  useEffect(() => {
    if (signedOut) router.replace("/");
  }, [signedOut, router]);

  if (!user) return null;

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center justify-between gap-4 border-b border-line bg-white px-4 py-2.5 md:px-8">
        <Link href="/home" className="text-lg font-bold tracking-tight">{APP_NAME}</Link>
        <p className="flex items-center gap-4 text-sm">
          <span className="font-semibold">{user.name}</span>
          <button onClick={signOut} className="py-1 font-semibold text-brand hover:underline">Switch user</button>
        </p>
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
      {/* An open chat places its own, so it never covers the question box. */}
      {!pathname.startsWith("/chat/") && <AskAiButton className="fixed right-4 bottom-4 md:right-8 md:bottom-6" />}
    </div>
  );
}
