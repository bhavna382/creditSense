import Link from "next/link";
import { AVOID, BASICS_LINKS, FACTORS, FIRST_STEPS, HELPS } from "@/lib/basics";
import { SCORE_BANDS } from "@/lib/analysis";
import { display, GUIDE_HEADING, GuideHeader } from "./guide";
import { Icon, type IconName } from "./icons";
import { QuestionNav } from "./question-nav";
import { EDGE, OfficialLinks } from "./section";

const BAND_COLOURS = ["bg-critical", "bg-serious", "bg-warning", "bg-good"];
const FACTOR_ICONS: IconName[] = ["calendar", "pie", "clock", "search"];
const QUESTIONS = [
  { id: "score", title: "What is a score?" },
  { id: "changes", title: "What changes it?" },
  { id: "start", title: "How do I start?" },
  { id: "habits", title: "What helps or hurts?" },
  { id: "check", title: "Where can I check it?" },
];

function Question({ index, children }: { index: number; children: React.ReactNode }) {
  const { id, title } = QUESTIONS[index];
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 border-line not-first:border-t not-first:pt-10 md:scroll-mt-8">
      <h2 id={`${id}-title`} className={GUIDE_HEADING}>{title}</h2>
      <div className="mt-4 space-y-5">{children}</div>
    </section>
  );
}

const Habits = ({ title, icon, box, colour, items }: { title: string; icon: IconName; box: string; colour: string; items: string[] }) => (
  <div className={`rounded-2xl p-5 ${box}`}>
    <h3 className={`flex items-center gap-2 text-xl font-semibold ${colour}`}><Icon name={icon} />{title}</h3>
    <ul className="mt-3 list-disc space-y-2 pl-5">{items.map((item) => <li key={item}>{item}</li>)}</ul>
  </div>
);

/** Facts: R1 to R6, R13, R17, R19, R37. */
export function Basics() {
  return (
    <div className={`${EDGE} pt-8 pb-10 md:pt-10`}>
      <GuideHeader title="Credit scores, from the start">
        A credit score is a number that shows lenders how you have handled borrowed money. A better one can make it easier to get a loan or card.
      </GuideHeader>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-8 md:mt-10 md:grid-cols-[13rem_minmax(0,1fr)] lg:grid-cols-[15rem_minmax(0,1fr)]">
        <QuestionNav questions={QUESTIONS} />

        <div className="space-y-10 text-lg leading-snug">
          <Question index={0}>
            <p>A CIBIL score runs from 300 to 900. CIBIL is a credit bureau, a company that keeps a record of your loans and cards.</p>
            <ol aria-label="Score ranges" className="flex gap-1 text-center">
              {SCORE_BANDS.map(({ name, from, to }, index) => (
                <li key={name} style={{ flexGrow: to - from }} className="min-w-0 basis-0">
                  <span aria-hidden className={`block h-2.5 rounded-full ${BAND_COLOURS[index]}`} />
                  <span className="mt-2.5 block text-base font-semibold">{name}</span>
                  <span className="block text-xs text-muted sm:text-sm">{from}–{to}</span>
                </li>
              ))}
            </ol>
            <p className="rounded-2xl bg-brand-soft p-5"><strong className="font-semibold">No score yet?</strong> That is not a bad score. It only means there isn&apos;t enough history yet.</p>
            <p className="text-sm text-muted">CIBIL doesn&apos;t publish official names for these ranges, and each lender has its own rules.</p>
          </Question>

          <Question index={1}>
            <dl className="divide-y divide-line rounded-2xl border border-line px-5">
              {FACTORS.map(({ title, detail }, index) => (
                <div key={title} className="grid grid-cols-[2.75rem_1fr] gap-x-4 py-5">
                  <span aria-hidden className="row-span-2 flex size-11 items-center justify-center rounded-xl bg-brand-soft text-brand"><Icon name={FACTOR_ICONS[index]} /></span>
                  <dt className="text-xl font-semibold">{title}</dt>
                  <dd className="mt-1 text-muted">{detail}</dd>
                </div>
              ))}
            </dl>
          </Question>

          <Question index={2}>
            <ol>
              {FIRST_STEPS.map(({ title, detail }, index) => (
                <li key={title} className="relative flex gap-4 pb-7 last:pb-0">
                  {index < FIRST_STEPS.length - 1 && <span aria-hidden className="absolute top-12 bottom-1 left-[1.3125rem] border-l-2 border-dashed border-brand/30" />}
                  <span aria-hidden className={`${display.className} flex size-11 shrink-0 items-center justify-center rounded-full bg-brand text-xl font-bold text-white`}>{index + 1}</span>
                  <span className="pt-2"><span className="block text-xl font-semibold">{title}</span><span className="mt-1 block text-muted">{detail}</span></span>
                </li>
              ))}
            </ol>
          </Question>

          <Question index={3}>
            <div className="grid gap-4 lg:grid-cols-2">
              <Habits title="What helps" icon="check" box="bg-green-50" colour="text-green-800" items={HELPS} />
              <Habits title="What to avoid" icon="close" box="bg-red-50" colour="text-red-800" items={AVOID} />
            </div>
          </Question>

          <Question index={4}>
            <p>Checking your own score doesn&apos;t lower it. A lender&apos;s check when you apply can, a little.</p>
            <OfficialLinks links={BASICS_LINKS} />
          </Question>

          <section aria-labelledby="find-card" className="flex flex-col gap-5 rounded-2xl border border-brand/30 bg-brand-soft p-5 lg:flex-row lg:items-center lg:p-7">
            <div className="flex flex-1 items-start gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white text-brand"><Icon name="card" className="size-6" /></span>
              <div>
                <h2 id="find-card" className="text-xl font-semibold">Ready for your first card?</h2>
                <p className="mt-1">Answer a few questions to see which one may suit you.</p>
              </div>
            </div>
            <Link href="/toolkit/cards" className="group flex shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3.5 font-semibold text-white shadow-sm transition-colors hover:bg-brand/90">
              Find a card <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
