"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ConfirmButton } from "@/components/confirm-button";
import { DisputeBadge } from "@/components/dispute-badge";
import { EmailLender, ProofList, Timeline, TrackerSteps } from "@/components/dispute-steps";
import { EDGE, LINK, OfficialLinks, Section } from "@/components/section";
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
        <h1 className="heading">We couldn&apos;t find this dispute</h1>
        <p className="mt-2 text-muted">It may have been removed, or belong to another account.</p>
        <Link href="/home/disputes" className="mt-4 inline-block font-semibold text-brand">See your disputes</Link>
      </div>
    );
  }

  const { intro, steps, help, ask } = GUIDES[dispute.issue];
  const reported = dispute.result === "reported";

  function remove() {
    router.replace("/home/disputes");
    deleteDispute(dispute!.id);
  }

  return (
    <div className="min-h-full bg-white pb-20 leading-relaxed">
      <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3 text-sm font-semibold">
        <Link href="/home/disputes" className="text-brand hover:underline">← All disputes</Link>
        <ConfirmButton
          label="Remove this dispute"
          className="text-red-700 hover:underline"
          title="Remove this dispute?"
          detail="Its steps and email draft will be deleted."
          confirm="Remove"
          onConfirm={remove}
        />
      </div>

      <article>
        <header className={`${EDGE} grid gap-x-12 gap-y-8 py-8 md:grid-cols-2 ${ask ? "bg-brand-soft" : "bg-red-50"}`}>
          <div>
            <h1 className="page-title">{ISSUES[dispute.issue].title}</h1>
            <p className="mt-2 text-lg">{dispute.account}</p>
            <p className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted">
              <DisputeBadge dispute={dispute} />
              Our reference: {disputeCode(dispute.id)}
            </p>
            <p className="mt-5">{intro}</p>
            <h2 className="subheading mt-6">What your report from {formatDate(dispute.reportDate)} shows</h2>
            <dl className="mt-3 grid grid-cols-2 gap-x-8 gap-y-4">
              {dispute.facts.map(({ label, value }) => (
                <div key={label} className="flex flex-col-reverse justify-end">
                  <dt className="text-sm text-muted">{label}</dt>
                  <dd className="text-xl font-bold">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          {ask ? (
            <EmailLender dispute={dispute} />
          ) : (
            <div>
              <h2 className="heading">If you think it is fraud, report it today</h2>
              <p className="mt-4">
                Use the <a href={LINKS.cybercrime.url} target="_blank" rel="noreferrer" className={LINK}>National Cyber Crime Portal</a>, or call{" "}
                <a href={LINKS.helpline.url} className={LINK}>1930</a>, the government&apos;s helpline for financial fraud.
              </p>
            </div>
          )}
        </header>

        {ask ? (
          <>
            <Section title="Gather your proof">
              <p>The lender will check your word against its records, so proof makes the difference. Tick what you have.</p>
              <ProofList dispute={dispute} />
            </Section>
            <Section band title="Raise it with CIBIL">
              <Timeline items={steps} />
              <a href={LINKS.cibilDispute.url} target="_blank" rel="noreferrer" className={`inline-block ${LINK}`}>Open CIBIL&apos;s dispute page</a>
            </Section>
            <Section title="Track your reply here">
              <TrackerSteps dispute={dispute} />
            </Section>
          </>
        ) : (
          <Section title="What to do now">
            <Timeline urgent items={steps} />
            <button
              onClick={() => changeDispute(dispute.id, { result: reported ? undefined : "reported" })}
              className="rounded-xl border border-line bg-white px-5 py-2.5 font-semibold hover:border-brand"
            >
              {reported ? "I still need to report this" : "I've reported this"}
            </button>
          </Section>
        )}

        <Section band title="Official places to get help">
          <OfficialLinks links={help} />
        </Section>
      </article>
    </div>
  );
}
