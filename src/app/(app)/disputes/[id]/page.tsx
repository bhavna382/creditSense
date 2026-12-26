"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { DisputeBadge } from "@/components/dispute-badge";
import { EmailLender, ProofList, Timeline, TrackerSteps } from "@/components/dispute-steps";
import { ISSUES } from "@/lib/actions";
import { GUIDES, LINKS } from "@/lib/disputes";
import { formatDate } from "@/lib/format";
import { changeDispute, deleteDispute, disputeCode, useSession } from "@/lib/store";

const COLUMN = "mx-auto max-w-4xl px-5";

/** `band` gives the section a full-width tint, so the page has some rhythm without boxes. */
function Section({ title, band, centered, children }: { title: string; band?: boolean; centered?: boolean; children: React.ReactNode }) {
  return (
    <section className={band ? "bg-canvas" : ""}>
      <div className={`${COLUMN} py-10 ${centered ? "text-center" : ""}`}>
        <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
        <div className="mt-5 space-y-5">{children}</div>
      </div>
    </section>
  );
}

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
    <article className="flex min-h-full flex-col bg-white leading-relaxed">
      <header className={ask ? "bg-brand-soft" : "bg-red-50"}>
        <div className={`${COLUMN} py-10 text-center`}>
          <Link href="/disputes" className="font-semibold text-brand">← All disputes</Link>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-balance">{ISSUES[dispute.issue].title}</h1>
          <p className="mt-3 text-lg">{dispute.account}</p>
          <p className="mt-4 flex flex-wrap items-center justify-center gap-3 text-sm text-muted">
            <DisputeBadge dispute={dispute} />
            Our reference: {disputeCode(dispute.id)}
          </p>
        </div>
      </header>

      <section className={`${COLUMN} w-full py-10`}>
        <p className="text-xl leading-relaxed">{intro}</p>
        <h2 className="mt-8 text-center text-muted">What your report from {formatDate(dispute.reportDate)} shows</h2>
        <dl className="mt-4 flex flex-wrap justify-center gap-x-12 gap-y-5 text-center">
          {dispute.facts.map(({ label, value }) => (
            <div key={label} className="flex flex-col-reverse justify-end">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="text-xl font-bold">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {ask ? (
        <>
          <Section band title="1. Gather your proof">
            <p>The lender will check your word against its records, so proof makes the difference. Tick what you have.</p>
            <ProofList dispute={dispute} />
          </Section>
          <Section title="2. Raise it with CIBIL">
            <Timeline items={steps} />
            <a href={LINKS.cibilDispute.url} target="_blank" rel="noreferrer" className="inline-block font-semibold text-brand underline underline-offset-4">Open CIBIL&apos;s dispute page</a>
          </Section>
          <Section band title={`3. Email ${dispute.lender} (optional)`}>
            <EmailLender dispute={dispute} />
          </Section>
          <Section centered title="4. Track the reply">
            <TrackerSteps dispute={dispute} />
          </Section>
        </>
      ) : (
        <Section band title="What to do now">
          <Timeline urgent items={steps} />
          <button
            onClick={() => changeDispute(dispute.id, { result: reported ? undefined : "reported" })}
            className="rounded-xl border border-line bg-white px-5 py-2.5 font-semibold hover:border-brand"
          >
            {reported ? "I still need to report this" : "I've reported this"}
          </button>
        </Section>
      )}

      <p className="py-6 text-center">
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
      </p>

      <footer className="mt-auto bg-ink text-white">
        <div className={`${COLUMN} py-10`}>
          <h2 className="text-lg font-semibold">Official places to get help</h2>
          <ul className="mt-5 grid gap-x-10 gap-y-5 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {help.map(({ name, url, use }) => (
              <li key={url}>
                <a href={url} target={url.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="font-semibold underline underline-offset-4">{name}</a>
                <span className="mt-1 block text-white/75">{use}</span>
              </li>
            ))}
          </ul>
        </div>
      </footer>
    </article>
  );
}
