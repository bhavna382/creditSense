"use client";

import { useState } from "react";
import { EDGE, LINK, PageTitle, Section } from "@/components/section";
import { CARDS, CARDS_CHECKED, explainCard, findCards, reasonsToWait, WORK, type Answers, type Card } from "@/lib/cards";
import { formatDate, formatRupees } from "@/lib/format";
import { latestReport, useSession } from "@/lib/store";

type Option = { label: string; value: number };
/** Each option stands for its lowest amount, so we never assume more than the user has. */
const INCOMES: Option[] = [
  { label: "No income", value: 0 },
  { label: "Below ₹25,000", value: 1 },
  { label: "₹25,000 to ₹29,999", value: 25000 },
  { label: "₹30,000 or more", value: 30000 },
];
const DEPOSITS: Option[] = [
  { label: "No, or less than ₹10,000", value: 0 },
  { label: "₹10,000", value: 10000 },
  { label: "₹20,000", value: 20000 },
  { label: "₹25,000", value: 25000 },
  { label: "₹50,000 or more", value: 50000 },
];
const SCORES: Option[] = [
  { label: "No score, or not sure", value: 0 },
  { label: "Below 750", value: 300 },
  { label: "750 or more", value: 750 },
];

function Question({ title, hint, options, value, onChange }: { title: string; hint?: string; options: { label: string; value: number | string }[]; value?: number | string; onChange: (value: never) => void }) {
  return (
    <fieldset>
      <legend className="text-lg font-semibold">{title}</legend>
      {hint && <p className="text-muted">{hint}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.label} className={`cursor-pointer rounded-full border px-4 py-2 has-focus-visible:outline-2 has-focus-visible:outline-brand ${value === option.value ? "border-brand bg-brand-soft font-semibold" : "border-line hover:border-brand"}`}>
            <input type="radio" name={title} checked={value === option.value} onChange={() => onChange(option.value as never)} className="sr-only" />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const Terms = ({ card }: { card: Card }) => (
  <>
    <dl className="mt-3 grid gap-x-10 gap-y-3 md:grid-cols-3">
      {[
        ["Deposit", card.deposit ? `At least ${formatRupees(card.deposit)}` : "Not needed"],
        ["Fees", card.fee],
        ["Who can apply", card.who],
      ].map(([label, value]) => (
        <div key={label}>
          <dt className="text-sm text-muted">{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
    <a href={card.url} target="_blank" rel="noreferrer" className={`mt-3 inline-block ${LINK}`}>See {card.name} on the bank&apos;s site</a>
  </>
);

const CardList = ({ cards }: { cards: Card[] }) => (
  <ul className="divide-y divide-line border-y border-line">
    {cards.map((card) => (
      <li key={card.id} className="py-5">
        <h3 className="text-lg font-semibold">{card.name}</h3>
        <Terms card={card} />
      </li>
    ))}
  </ul>
);

function Result({ answers, waitFor }: { answers: Answers; waitFor: string[] }) {
  const [best, ...others] = findCards(answers);

  if (waitFor.length) {
    return (
      <Section band title="It's better to wait before you apply">
        <ul className="list-disc space-y-2 pl-5">{waitFor.map((reason) => <li key={reason}>{reason}</li>)}</ul>
        {best && (
          <>
            <p>When you&apos;re ready, these are the cards that fit your answers.</p>
            <CardList cards={[best, ...others]} />
          </>
        )}
      </Section>
    );
  }
  if (!best) {
    return (
      <Section band title="No card on our list fits yet">
        <p>
          The simplest start is a card against a fixed deposit. The smallest deposit on our list is {formatRupees(Math.min(...CARDS.flatMap(({ deposit }) => deposit ?? [])))}. Save towards that first, and don&apos;t borrow to do it.
        </p>
      </Section>
    );
  }
  return (
    <>
      <section className={`${EDGE} bg-brand-soft py-8`}>
        <p className="w-fit rounded-full bg-brand px-3 py-1 text-sm font-semibold text-white">Recommended for you</p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight">{best.name}</h2>
        <p className="mt-2 text-lg">{explainCard(best, answers)}</p>
        <Terms card={best} />
      </section>
      {others.length > 0 && <Section title="Other cards that may suit you"><CardList cards={others} /></Section>}
    </>
  );
}

export default function CardsPage() {
  const session = useSession();
  const [answers, setAnswers] = useState<Partial<Omit<Answers, "score">> & { score?: number }>({});
  if (!session) return null;
  const report = latestReport(session.reports);
  const set = (change: typeof answers) => setAnswers({ ...answers, ...change });

  const { income, work, deposit } = answers;
  const score = report ? report.data.score : answers.score === undefined ? undefined : answers.score || null;
  const complete = income !== undefined && work && deposit !== undefined && score !== undefined;

  return (
    <>
      <PageTitle title="Find a card that suits you now">Answer a few questions. Your answers stay on this page and aren&apos;t saved.</PageTitle>
      <div className={`${EDGE} space-y-7 py-8`}>
        {report ? (
          <p><span className="font-semibold">From your report: </span>{report.data.score === null ? "you don't have a score yet." : `your score is ${report.data.score}.`}</p>
        ) : (
          <Question title="What is your CIBIL score?" hint="Without your report, we can't check for overdue payments. If you have one, clear it before you apply." options={SCORES} value={answers.score} onChange={(value) => set({ score: value })} />
        )}
        <Question title="What do you do?" options={WORK.map((label) => ({ label, value: label }))} value={work} onChange={(value) => set({ work: value })} />
        <Question title="What is your monthly income?" options={INCOMES} value={income} onChange={(value) => set({ income: value })} />
        <Question
          title="Could you keep some money in a fixed deposit?"
          hint="It stays yours and earns interest, but you usually can't take it out while the card is open."
          options={DEPOSITS}
          value={deposit}
          onChange={(value) => set({ deposit: value })}
        />
      </div>
      <div aria-live="polite">
        {complete ? <Result answers={{ income, work, deposit, score }} waitFor={reasonsToWait(report)} /> : <p className={`${EDGE} pb-8 text-muted`}>Answer every question to see your result.</p>}
      </div>
      <p className={`${EDGE} py-8 text-sm text-muted`}>
        We read these terms on the banks&apos; own sites on {formatDate(CARDS_CHECKED)}. They can change, so check them before you apply. The bank decides who gets a card. We compare only {CARDS.length} cards, and we earn nothing from these links.
      </p>
    </>
  );
}
