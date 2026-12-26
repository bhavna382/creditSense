"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ActionCard } from "@/components/action-card";
import { APP_NAME } from "@/lib/config";
import { DEMO_USERS } from "@/lib/demo-users";
import { signIn, useAppState } from "@/lib/store";

/** Stands in for a real login. */
export default function StartPage() {
  const router = useRouter();
  const state = useAppState();
  const signedIn = Boolean(state?.userId);

  useEffect(() => {
    if (signedIn) router.replace("/chat");
  }, [signedIn, router]);

  if (!state || signedIn) return null;

  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col justify-center gap-10 px-4 py-12 md:px-8">
      <div>
        <h1 className="text-5xl font-bold tracking-tight text-brand sm:text-6xl">{APP_NAME}</h1>
        <p className="mt-4 max-w-xl text-xl text-balance text-muted">Understand your credit report, and fix what is holding your score back.</p>
      </div>
      <section aria-labelledby="choose">
        <h2 id="choose" className="text-lg font-semibold">Choose a demo user to continue</h2>
        <p className="mt-1 text-muted">These people are made up. You won&apos;t need any of your own details.</p>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {DEMO_USERS.map(({ id, name, summary }) => (
            <ActionCard key={id} title={name} detail={summary} cta={`Continue as ${name}`} onClick={() => signIn(id)} />
          ))}
        </div>
      </section>
    </main>
  );
}
