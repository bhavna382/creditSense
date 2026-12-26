"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { DisputeBadge } from "@/components/dispute-badge";
import { EmailDraft, ProofList, Section, Steps, TrackerSteps } from "@/components/dispute-steps";
import { ISSUES } from "@/lib/actions";
import { GUIDES, LINKS } from "@/lib/disputes";
import { formatDate } from "@/lib/format";
import { changeDispute, deleteDispute, disputeCode, useSession } from "@/lib/store";

export default function DisputePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const session = useSession();
  if (!session) return null;

  const dispute = session.disputes.find((item) => item.id === id);
  if (!dispute) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-xl font-semibold">This dispute isn&apos;t in this browser</h1>
        <p className="mt-2 text-muted">It may have been removed, or belong to another user or device.</p>
        <Link href="/disputes" className="mt-4 inline-block font-semibold text-brand">See your disputes</Link>
      </div>
    );
  }

  const { intro, proof, steps, help, ask } = GUIDES[dispute.issue];
  const reported = dispute.result === "reported";

  return (
    <div className="min-h-full bg-white">
      <article className="mx-auto max-w-4xl space-y-10 px-5 py-10 md:px-10">
        <Link href="/disputes" className="font-semibold text-brand">← All disputes</Link>
        <header className="space-y-2 border-b border-line pb-6">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight">{ISSUES[dispute.issue].title}</h1>
            <DisputeBadge dispute={dispute} />
          </div>
          <p className="text-muted">{dispute.account} · Our reference: {disputeCode(dispute.id)}</p>
        </header>

        <Section title={`What your report from ${formatDate(dispute.reportDate)} shows`}>
          <table className="w-full max-w-xl text-left">
            <tbody className="divide-y divide-line border-y border-line">
              {dispute.facts.map(({ label, value }) => (
                <tr key={label}>
                  <th scope="row" className="py-2 pr-6 font-normal text-muted">{label}</th>
                  <td className="py-2 font-semibold tabular-nums">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>{intro}</p>
        </Section>

        {ask ? (
          <>
            <Section title="1. Gather your proof">
              <p className="text-muted">Tick what you have. It will be listed in your email.</p>
              <ProofList dispute={dispute} />
            </Section>
            <Section title="2. Raise it with CIBIL">
              <Steps items={steps} />
              <a href={LINKS.cibilDispute.url} target="_blank" rel="noreferrer" className="inline-block font-semibold text-brand hover:underline">Open CIBIL&apos;s dispute page →</a>
            </Section>
            <Section title={`3. Email ${dispute.lender}`}>
              <EmailDraft dispute={dispute} />
            </Section>
            <Section title="4. Track the reply">
              <TrackerSteps dispute={dispute} />
            </Section>
          </>
        ) : (
          <Section title="What to do now">
            <Steps items={steps} />
            <button
              onClick={() => changeDispute(dispute.id, { result: reported ? undefined : "reported" })}
              className="rounded-xl border border-line px-5 py-2.5 font-semibold hover:border-brand"
            >
              {reported ? "I still need to report this" : "I've reported this"}
            </button>
          </Section>
        )}

        <Section title="Official places to get help">
          <ul className="list-disc space-y-2 pl-5">
            {help.map(({ name, url, use }) => (
              <li key={url}>
                <a href={url} target={url.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="font-semibold text-brand underline underline-offset-2">{name}</a>
                <br />
                {use}
              </li>
            ))}
          </ul>
        </Section>

        <button
          onClick={() => {
            if (!window.confirm("Remove this dispute and its email draft from this browser? This can't be undone.")) return;
            router.replace("/disputes");
            deleteDispute(dispute.id);
          }}
          className="text-sm font-semibold text-red-700 hover:underline"
        >
          Remove this dispute
        </button>
      </article>
    </div>
  );
}
