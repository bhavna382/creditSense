"use client";

import { useRouter } from "next/navigation";
import { ActionCard } from "@/components/action-card";
import { START_OPTIONS, startChat } from "@/lib/start";
import { useSession } from "@/lib/store";

export default function NewChatPage() {
  const router = useRouter();
  const name = useSession()?.user.name;

  return (
    <div className="mx-auto flex min-h-full max-w-4xl flex-col justify-center gap-8 px-4 py-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">Hi {name}, let&apos;s work on your credit score</h1>
        <p className="mt-3 text-lg text-muted">Where would you like to start?</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {START_OPTIONS.map(({ path, title, detail, cta }) => (
          <ActionCard key={path} title={title} detail={detail} cta={cta} onClick={() => router.push(startChat(path))} />
        ))}
      </div>
    </div>
  );
}
