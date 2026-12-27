"use client";

import { useState } from "react";
import { CardForm, describeAnswers } from "@/components/card-form";
import { CardImage } from "@/components/card-image";
import { Icon } from "@/components/icons";
import { EDGE, PageTitle } from "@/components/section";
import { CARDS, CARDS_CHECKED, explainCard, findCards, reasonsToWait, type Answers, type Card } from "@/lib/cards";
import { formatRupees } from "@/lib/format";
import { todayInIndia } from "@/lib/reminder";
import { latestReport, useSession } from "@/lib/store";

const Facts = ({ card }: { card: Card }) => (
  <dl className="grid w-full grid-cols-[2fr_3fr] gap-x-5">
    <div>
      <dt className="text-sm text-muted">Deposit</dt>
      <dd className="font-semibold">{card.deposit ? `At least ${formatRupees(card.deposit)}` : "Not needed"}</dd>
    </div>
    <div>
      <dt className="text-sm text-muted">Fees</dt>
      <dd className="font-semibold">{card.fee}</dd>
    </div>
  </dl>
);

const BankLink = ({ card, className }: { card: Card; className: string }) => (
  <a href={card.url} target="_blank" rel="noreferrer" aria-label={`See ${card.name} on the bank's site`} className={`rounded-xl px-5 py-2.5 text-center font-semibold whitespace-nowrap transition-colors ${className}`}>
    See on the bank&apos;s site <span aria-hidden>↗</span>
  </a>
);

const Needs = ({ card }: { card: Card }) => <p className="text-sm text-muted"><span className="sr-only">What the bank asks for: </span>{card.needs}</p>;

const BestCard = ({ card, reason }: { card: Card; reason: string }) => (
  <section aria-labelledby="best" className="grid gap-x-8 gap-y-5 rounded-2xl border-2 border-brand bg-white p-5 md:grid-cols-[2fr_3fr] md:p-6">
    <CardImage card={card} className="h-56 md:h-72 md:self-center" />
    <div className="flex flex-col items-start gap-4">
      <p className="rounded-full bg-brand-soft px-3.5 py-1 text-sm font-semibold text-brand">Recommended for you</p>
      <h2 id="best" className="text-2xl font-bold tracking-tight">{card.name}</h2>
      <p className="rounded-xl bg-brand-soft px-4 py-3"><strong className="font-semibold">Why this card:</strong> {reason}</p>
      <Facts card={card} />
      <Needs card={card} />
      <BankLink card={card} className="w-full bg-brand text-white hover:bg-brand/90 sm:w-auto" />
    </div>
  </section>
);

const CardBoxes = ({ cards }: { cards: Card[] }) => (
  <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
    {cards.map((card) => (
      <li key={card.id} className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5">
        <CardImage card={card} className="h-52" />
        <h3 className="subheading">{card.name}</h3>
        <Facts card={card} />
        <Needs card={card} />
        <BankLink card={card} className="mt-auto bg-brand-soft text-brand hover:bg-brand/15" />
      </li>
    ))}
  </ul>
);

function Results({ answers, waitFor }: { answers: Answers; waitFor: string[] }) {
  const cards = findCards(answers);
  const wait = waitFor.length > 0;
  const [best, ...others] = cards;
  return (
    <>
      {wait && (
        <section className="rounded-2xl border border-warning bg-amber-50 p-6">
          <h2 className="heading">It&apos;s better to wait before you apply</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">{waitFor.map((reason) => <li key={reason}>{reason}</li>)}</ul>
          {cards.length > 0 && <p className="mt-3">When you&apos;re ready, the cards below fit your answers.</p>}
        </section>
      )}
      {cards.length > 0 ? (
        <>
          {!wait && <BestCard card={best} reason={explainCard(best, answers)} />}
          {(wait || others.length > 0) && (
            <section aria-labelledby="fitting">
              <h2 id="fitting" className="heading mb-4">{wait ? "Cards that fit your answers" : "Other cards that fit"}</h2>
              <CardBoxes cards={wait ? cards : others} />
            </section>
          )}
        </>
      ) : (
        <section className="rounded-2xl border border-line p-6">
          <h2 className="heading">No card on our list fits yet</h2>
          <p className="mt-2">
            {answers.age < 18 ? "You need to be 18 to get a credit card of your own." : <>The simplest start is a card against a fixed deposit. You can begin with {formatRupees(1000)}, but a larger deposit gives a more useful limit. Save towards that first, and don&apos;t borrow to do it.</>}
          </p>
        </section>
      )}
    </>
  );
}

export default function CardsPage() {
  const session = useSession();
  const [answers, setAnswers] = useState<Answers>();
  const [asking, setAsking] = useState(true);
  const [showAll, setShowAll] = useState(false);
  if (!session) return null;
  const report = latestReport(session.reports);
  const fitting = answers ? findCards(answers) : [];
  const rest = CARDS.filter((card) => !fitting.includes(card));

  return (
    <>
      <PageTitle title={answers ? "Cards that may suit you" : "Find a card that suits you now"}>
        {answers ? "These fit the answers you gave. The bank still decides who gets a card." : "Answer a few questions and see which cards fit, and why."}
      </PageTitle>
      <div className={`${EDGE} space-y-6 py-8`}>
        {answers ? (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <ul aria-label="Your answers" className="flex basis-full flex-wrap gap-2 sm:flex-1 sm:basis-0">
              {describeAnswers(answers, report).map((answer) => <li key={answer} className="rounded-full bg-canvas px-3.5 py-1.5 text-sm">{answer}</li>)}
            </ul>
            <button onClick={() => setAsking(true)} className="font-semibold text-brand hover:underline">Change my answers</button>
          </div>
        ) : (
          <button onClick={() => setAsking(true)} className="rounded-xl bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand/90">Answer the questions</button>
        )}
        {answers && <Results answers={answers} waitFor={reasonsToWait(report, session.disputes, todayInIndia())} />}
        {showAll && rest.length > 0 && (
          <section aria-labelledby="all-cards" className="pt-4">
            <h2 id="all-cards" className="heading">{answers ? "The other cards we compare" : "All the cards we compare"}</h2>
            {answers && <p className="mt-1">These don&apos;t match your answers, so the bank may say no.</p>}
            <div className="mt-4"><CardBoxes cards={rest} /></div>
          </section>
        )}
        {rest.length > 0 && (
          <button aria-expanded={showAll} onClick={() => setShowAll(!showAll)} className={`flex items-center gap-2 rounded-full bg-brand-soft px-6 py-3 font-semibold text-brand transition-colors hover:bg-brand/15 ${answers || showAll ? "mx-auto" : ""}`}>
            {showAll ? "Show fewer cards" : answers ? `See ${rest.length} more ${rest.length === 1 ? "card" : "cards"}` : `See all ${CARDS.length} cards`}
            <Icon name="chevron" className={`size-5 transition-transform ${showAll ? "rotate-180" : ""}`} />
          </button>
        )}
        {(answers || showAll) && (
          <p className="text-sm text-muted">
            We read these terms on the banks&apos; own sites in {CARDS_CHECKED}. They can change, so check them before you apply.
          </p>
        )}
      </div>
      {asking && <CardForm report={report} answers={answers} onSubmit={setAnswers} onClose={() => setAsking(false)} />}
    </>
  );
}
