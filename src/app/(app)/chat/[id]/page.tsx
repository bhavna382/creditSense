"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ActionCard } from "@/components/action-card";
import { Basics } from "@/components/basics";
import { ReportIntake } from "@/components/report-intake";
import { useSession } from "@/lib/store";

export default function ChatPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const session = useSession();
  if (!session) return null;

  const chat = session.chats.find((item) => item.id === id);
  if (!chat) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-xl font-semibold">This chat isn&apos;t in this browser</h1>
        <p className="mt-2 text-muted">It may have been deleted, or belong to another user or device.</p>
        <Link href="/chat" className="mt-4 inline-block font-semibold text-brand">Start a new chat</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-8 md:px-8">
      <h1 className="sr-only">{chat.title}</h1>
      {chat.messages.map(({ id, role, text }) => (
        <p
          key={id}
          className={`w-fit max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-3 ${role === "user" ? "ml-auto bg-brand text-white" : "border border-line bg-white"}`}
        >
          {text}
        </p>
      ))}
      {chat.path === "new" && (
        <>
          <article className="overflow-hidden rounded-2xl border border-line bg-white leading-relaxed"><Basics /></article>
          <div className="grid gap-4 sm:grid-cols-2">
            <ActionCard title="Find a card to start with" detail="Answer a few questions and see one recommendation, with the reason." cta="Open the card finder" onClick={() => router.push("/toolkit/cards")} />
            <ActionCard title="Work out a loan's cost" detail="See the monthly payment and total interest before you borrow." cta="Open the EMI calculator" onClick={() => router.push("/toolkit/emi")} />
          </div>
        </>
      )}
      {chat.path === "report" && (
        <ReportIntake key={chat.id} chat={chat} report={session.reports.find((item) => item.id === chat.reportId)} />
      )}
    </div>
  );
}
