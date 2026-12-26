"use client";

import { useRouter } from "next/navigation";
import { AskBox } from "@/components/ask-box";
import { suggestQuestions } from "@/lib/assistant";
import { createChat, useSession } from "@/lib/store";

export default function NewChatPage() {
  const router = useRouter();
  const session = useSession();
  if (!session) return null;
  const start = (question: string) => router.push(`/chat/${createChat(question)}`);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-6 px-4 py-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">Hi {session.user.name}, what would you like to know?</h1>
        <p className="mt-3 text-lg text-muted">Ask anything about your credit score, report, cards or loans.</p>
      </div>
      <AskBox onAsk={start} autoFocus />
      <ul aria-label="Suggested questions" className="flex flex-wrap gap-2">
        {suggestQuestions(session).map((question) => (
          <li key={question}>
            <button onClick={() => start(question)} className="rounded-full border border-line bg-white px-4 py-2.5 text-left hover:border-brand hover:text-brand">{question}</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
