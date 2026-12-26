"use client";

import { useState } from "react";
import { CardForm } from "@/components/card-form";
import { EDGE, LINK, PageTitle } from "@/components/section";
import { CARDS, CARDS_CHECKED, explainCard, findCards, reasonsToWait, type Answers, type Card } from "@/lib/cards";
import { formatDate, formatRupees } from "@/lib/format";
import { latestReport, useSession } from "@/lib/store";

/** `reason` marks the recommended card. */
function CardBox({ card, reason }: { card: Card; reason?: string }) {
  return (
    <li className={`relative flex flex-col rounded-2xl border bg-white p-6 ${reason ? "border-2 border-brand shadow-md" : "border-line"}`}>
      {reason && <p className="absolute -top-4 left-6 rounded-full bg-brand px-4 py-1 text-sm font-semibold text-white">Recommended</p>}
      <h2 className="text-xl font-bold tracking-tight">{card.name}</h2>
      {reason && <p className="mt-2">{reason}</p>}
      <dl className="mt-4 mb-5 space-y-3">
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
      <a href={card.url} target="_blank" rel="noreferrer" aria-label={`See ${card.name} on the bank's site`} className={`mt-auto w-fit ${LINK}`}>See it on the bank&apos;s site</a>
    </li>
  );
}

function Results({ answers, waitFor }: { answers: Answers; waitFor: string[] }) {
  const cards = findCards(answers);
  const wait = waitFor.length > 0;
  return (
    <>
      {wait && (
        <section className="rounded-2xl border border-warning bg-amber-50 p-6">
          <h2 className="text-xl font-bold tracking-tight">It&apos;s better to wait before you apply</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">{waitFor.map((reason) => <li key={reason}>{reason}</li>)}</ul>
          {cards.length > 0 && <p className="mt-3">When you&apos;re ready, the cards below fit your answers.</p>}
        </section>
      )}
      {cards.length > 0 ? (
        <ul className="grid gap-x-6 gap-y-8 pt-4 lg:grid-cols-2">
          {cards.map((card, index) => <CardBox key={card.id} card={card} reason={index === 0 && !wait ? explainCard(card, answers) : undefined} />)}
        </ul>
      ) : (
        <section className="rounded-2xl border border-line p-6">
          <h2 className="text-xl font-bold tracking-tight">No card on our list fits yet</h2>
          <p className="mt-2">
            The simplest start is a card against a fixed deposit. The smallest deposit on our list is {formatRupees(Math.min(...CARDS.flatMap(({ deposit }) => deposit ?? [])))}. Save towards that first, and don&apos;t borrow to do it.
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
        <button onClick={() => setAsking(true)} className={answers ? "rounded-xl border border-line px-5 py-2.5 font-semibold hover:border-brand" : "rounded-xl bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand/90"}>
          {answers ? "Change my answers" : "Answer the questions"}
        </button>
        {answers && <Results answers={answers} waitFor={reasonsToWait(report)} />}
        {showAll && rest.length > 0 && (
          <section aria-labelledby="all-cards" className="pt-4">
            <h2 id="all-cards" className="text-2xl font-bold tracking-tight">{answers ? "The other cards we compare" : "All the cards we compare"}</h2>
            {answers && <p className="mt-1">These don&apos;t match your answers, so the bank may say no.</p>}
            <ul className="mt-5 grid gap-6 lg:grid-cols-2">{rest.map((card) => <CardBox key={card.id} card={card} />)}</ul>
          </section>
        )}
        {rest.length > 0 && (
          <button aria-expanded={showAll} onClick={() => setShowAll(!showAll)} className="block w-full rounded-xl border border-line px-5 py-3 font-semibold text-brand hover:border-brand">
            {showAll ? "Show fewer cards" : `Explore all ${CARDS.length} cards`}
          </button>
        )}
        {(answers || showAll) && (
          <p className="text-sm text-muted">
            We read these terms on the banks&apos; own sites on {formatDate(CARDS_CHECKED)}. They can change, so check them before you apply. We compare only {CARDS.length} cards, and we earn nothing from these links.
          </p>
        )}
      </div>
      {asking && <CardForm report={report} answers={answers} onSubmit={setAnswers} onClose={() => setAsking(false)} />}
    </>
  );
}
