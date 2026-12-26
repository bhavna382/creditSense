import Link from "next/link";
import { LINK, PageTitle, Section } from "@/components/section";
import { KEY_FACTS_URL, LOAN_TYPES } from "@/lib/loans";

export default function LoansPage() {
  return (
    <>
      <PageTitle title="Types of loan, in simple words">You don&apos;t need a loan to build a credit score. If you do need to borrow, this shows which type fits which situation.</PageTitle>

      <Section title="Which one, and when">
        <ul className="divide-y divide-line border-y border-line">
          {LOAN_TYPES.map(({ name, security, what, choose, careful }) => (
            <li key={name} className="grid gap-x-12 gap-y-4 py-7 md:grid-cols-[2fr_3fr]">
              <div>
                <h3 className="text-xl font-semibold">{name}</h3>
                <p className="mt-1">{what}</p>
                <p className="mt-2 text-muted">What you pledge: <span className="font-semibold text-ink">{security}</span></p>
              </div>
              <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                <div>
                  <dt className="font-semibold text-green-800">Choose it when</dt>
                  <dd>{choose}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-red-700">Be careful</dt>
                  <dd>{careful}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      </Section>

      <Section band title="Before you borrow">
        <ul className="list-disc space-y-2 pl-5">
          <li>Borrow only what you need, and only if you can pay the EMI every month.</li>
          <li>A loan with something pledged is often cheaper, but you can lose what you pledged.</li>
          <li>
            Ask the lender for the <a href={KEY_FACTS_URL} target="_blank" rel="noreferrer" className={LINK}>Key Facts Statement</a>. It shows the APR, which is the yearly cost with interest and charges together. Use it to compare lenders.
          </li>
        </ul>
        <Link href="/toolkit/emi" className="inline-block rounded-xl bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand/90">Work out the monthly payment</Link>
        <p className="text-sm text-muted">This is general information. We don&apos;t suggest lenders or earn from loans.</p>
      </Section>
    </>
  );
}
