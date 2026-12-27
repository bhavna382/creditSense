"use client";

import { DisputeCard } from "@/components/dispute-card";
import { DisputeForm } from "@/components/dispute-form";
import { GUIDE_HEADING, GuideHeader } from "@/components/guide";
import { Icon } from "@/components/icons";
import { LINK } from "@/components/section";
import { VideoPlayer } from "@/components/video-player";
import { nameOf } from "@/lib/actions";
import { CHECKS, CIBIL_STEPS, LINKS, OTHER_TOPICS } from "@/lib/disputes";
import { latestReport, useSession } from "@/lib/store";

/** One numbered part of the process, joined to the next by a line. */
const Step = ({ number, title, children }: { number: number; title: string; children: React.ReactNode }) => (
  <li className="relative pb-13 pl-13 last:pb-0 md:pl-15 not-last:before:absolute not-last:before:top-12 not-last:before:bottom-2 not-last:before:left-[1.1875rem] not-last:before:w-0.5 not-last:before:bg-line">
    <span aria-hidden className="absolute top-0 left-0 flex size-10 items-center justify-center rounded-full bg-brand font-semibold text-white">{number}</span>
    <h3 className={`${GUIDE_HEADING} pt-1 md:pt-0.5`}>{title}</h3>
    <div className="mt-4 space-y-5">{children}</div>
  </li>
);

const External = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className={LINK}>{children}</a>
);

export default function DisputesPage() {
  const session = useSession();
  if (!session) return null;
  const { disputes, reports } = session;
  const accounts = latestReport(reports)?.data.accounts.map(nameOf) ?? [];

  return (
    <div className="space-y-6">
      <GuideHeader title="Disputes">Raise it on CIBIL&apos;s website for free. We help you keep track of the 30 days.</GuideHeader>

      {disputes.length > 0 && (
        <section aria-labelledby="yours">
          <h2 id="yours" className="heading">Your disputes</h2>
          <ul className="mt-3 space-y-3">
            {disputes.map((dispute) => <DisputeCard key={dispute.id} dispute={dispute} />)}
          </ul>
        </section>
      )}

      <section aria-labelledby="process" className="rounded-2xl border border-line bg-white p-5 text-lg leading-relaxed md:p-10">
        <h2 id="process" className="sr-only">How to raise a dispute</h2>
        <ol className="max-w-[52rem]">
          <Step number={1} title="Check it's really a mistake">
            <dl className="space-y-4">
              {CHECKS.map(({ title, detail }) => (
                <div key={title}>
                  <dt className="text-xl font-semibold">{title}</dt>
                  <dd className="text-muted">{detail}</dd>
                </div>
              ))}
            </dl>
            <p className="rounded-xl bg-red-50 px-4 py-3">
              <strong>Still not yours?</strong> It could be fraud. Call <External href={LINKS.helpline}>1930</External> or report it at{" "}
              <External href={LINKS.cybercrime}>cybercrime.gov.in</External>, then raise a dispute too.
            </p>
          </Step>

          <Step number={2} title="Raise it on CIBIL's website">
            <div className="flex items-start gap-4 rounded-xl border border-warning bg-amber-50 px-5 py-4 text-xl leading-normal">
              <Icon name="bank" className="size-7.5 shrink-0" />
              <p><strong>CIBIL can only change what your lender confirms,</strong> so you can also complain to your lender directly.</p>
            </div>
            <ol className="list-decimal space-y-3 pl-6 marker:font-semibold marker:text-brand">
              {CIBIL_STEPS.map((step) => <li key={step} className="pl-1">{step}</li>)}
            </ol>
            <p><External href={LINKS.cibilDispute}>Open CIBIL&apos;s website</External></p>
            <h4 className="mb-3 pt-3 text-xl font-semibold">Watch how it&apos;s done</h4>
            <VideoPlayer href={LINKS.cibilVideo} title="How to raise a dispute on the CIBIL website" source="CIBIL's own video." />
          </Step>

          <Step number={3} title="Start your 30-day countdown">
            <p>Once you have raised it, note the date here.</p>
            <DisputeForm topics={[...accounts, ...OTHER_TOPICS]} />
          </Step>

          <Step number={4} title="When the reply comes, or the 30 days end">
            <dl className="space-y-4">
              <div>
                <dt className="text-xl font-semibold">It was corrected</dt>
                <dd className="text-muted">Get a new report and check that the change is there.</dd>
              </div>
              <div>
                <dt className="text-xl font-semibold">It wasn&apos;t changed</dt>
                <dd className="text-muted">You must be given the reasons. If you disagree, contact CIBIL&apos;s nodal officer.</dd>
              </div>
              <div>
                <dt className="text-xl font-semibold">There is no reply after 30 days</dt>
                <dd className="text-muted">You may be owed ₹100 for each extra day. Your countdown will show who to contact.</dd>
              </div>
            </dl>
          </Step>
        </ol>
      </section>
    </div>
  );
}
