import Link from "next/link";
import { GUIDE_HEADING, GUIDE_SUBHEADING, GuideHeader } from "@/components/guide";
import { Icon, type IconName } from "@/components/icons";
import { LoanIcon } from "@/components/loan-icon";
import { EDGE, LINK } from "@/components/section";
import { KEY_FACTS_URL, LOAN_TYPES } from "@/lib/loans";

const Points = ({ title, icon, points, box, colour }: { title: string; icon: IconName; points: string[]; box: string; colour: string }) => (
  <section className={`rounded-xl p-4 md:p-5 ${box}`}>
    <h3 className={`flex items-center gap-2 ${GUIDE_SUBHEADING} ${colour}`}><Icon name={icon} />{title}</h3>
    <ul className="mt-2 list-disc space-y-2 pl-5">
      {points.map((point) => <li key={point}>{point}</li>)}
    </ul>
  </section>
);

export default function LoansPage() {
  return (
    <div className={`${EDGE} pt-8 pb-10 md:pt-10`}>
      <GuideHeader title="Types of loan, in simple words">You don&apos;t need a loan to build a credit score. If you do need money, these are the common types.</GuideHeader>

      <div className="mt-8 space-y-6 text-lg leading-snug md:mt-10">
        <section aria-labelledby="emi" className="flex flex-col gap-5 rounded-2xl border border-brand/30 bg-brand-soft p-5 md:flex-row md:items-center md:p-7">
          <div className="flex flex-1 items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white text-brand"><Icon name="calculator" className="size-6" /></span>
            <div>
              <h2 id="emi" className={GUIDE_SUBHEADING}>Can you afford the monthly payment?</h2>
              <p className="mt-1">Check before you borrow. Enter the amount, interest rate and loan length to see your EMI and the total interest. It also helps you compare two loan offers.</p>
            </div>
          </div>
          <Link href="/toolkit/emi" className="group flex shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3.5 font-semibold text-white shadow-sm transition-colors hover:bg-brand/90">
            Work out my EMI <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
          </Link>
        </section>

        <ul className="space-y-5">
          {LOAN_TYPES.map(({ name, icon, what, security, good, careful }) => (
            <li key={name} className="rounded-2xl border border-line p-5 md:p-7">
              <div className="flex flex-col gap-4 md:flex-row md:items-center">
                <div className="flex flex-1 items-center gap-4">
                  <LoanIcon name={icon} />
                  <div className="min-w-0">
                    <h2 className={GUIDE_HEADING}>{name}</h2>
                    <p className="mt-1 text-muted">{what}</p>
                  </div>
                </div>
                <p className="flex w-fit items-center gap-2 rounded-xl bg-canvas px-4 py-2">
                  <Icon name="lock" className="size-4 text-muted" />
                  <span><span className="text-muted">Security:</span> <span className="font-semibold">{security}</span></span>
                </p>
              </div>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <Points title="Good to know" icon="check" points={good} box="bg-green-50" colour="text-green-800" />
                <Points title="Be careful" icon="alert" points={careful} box="bg-red-50" colour="text-red-800" />
              </div>
            </li>
          ))}
        </ul>

        <p>
          Before you sign, ask for the <a href={KEY_FACTS_URL} target="_blank" rel="noreferrer" className={LINK}>Key Facts Statement</a>. It shows the full yearly cost of the loan.
        </p>
        <p className="text-sm text-muted">Security is what the lender can take if you don&apos;t repay. This is general information. We don&apos;t suggest lenders or earn from loans.</p>
      </div>
    </div>
  );
}
