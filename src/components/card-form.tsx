"use client";

import { useEffect, useRef, useState } from "react";
import { Modal } from "@/components/modal";
import { WORK, type Answers } from "@/lib/cards";
import type { SavedReport } from "@/lib/store";

type Option = { label: string; value: number };
/** Each option stands for its lowest amount, so we never assume more than the user has. */
const AGES: Option[] = [
  { label: "Under 18", value: 0 },
  { label: "18 to 20", value: 18 },
  { label: "21 to 65", value: 21 },
  { label: "Over 65", value: 66 },
];
const INCOMES: Option[] = [
  { label: "No income", value: 0 },
  { label: "Below ₹20,000", value: 1 },
  { label: "₹20,000 to ₹24,999", value: 20000 },
  { label: "₹25,000 to ₹29,999", value: 25000 },
  { label: "₹30,000 or more", value: 30000 },
];
const DEPOSITS: Option[] = [
  { label: "No, or less than ₹1,000", value: 0 },
  { label: "₹1,000 to ₹9,999", value: 1000 },
  { label: "₹10,000 to ₹14,999", value: 10000 },
  { label: "₹15,000 to ₹19,999", value: 15000 },
  { label: "₹20,000 to ₹24,999", value: 20000 },
  { label: "₹25,000 to ₹49,999", value: 25000 },
  { label: "₹50,000 or more", value: 50000 },
];
const NO_SCORE = "none";
const SCORES = [
  { label: "I don't have one yet", value: NO_SCORE },
  { label: "I'm not sure", value: "unsure" },
  { label: "Below 750", value: 300 },
  { label: "750 or more", value: 750 },
];

/** The answers in the user's words, to show above the results. */
export function describeAnswers({ score, age, income, work, deposit }: Answers, report?: SavedReport): string[] {
  const label = (options: Option[], value: number) => options.find((option) => option.value === value)!.label;
  const scoreLabel =
    score === null ? "No score yet" : score === "unsure" ? "Not sure of my score" : report ? `Score ${score}` : `Score ${SCORES.find(({ value }) => value === score)!.label.toLowerCase()}`;
  return [scoreLabel, `Age ${label(AGES, age).toLowerCase()}`, work, `Income: ${label(INCOMES, income).toLowerCase()}`, `Deposit: ${label(DEPOSITS, deposit).toLowerCase()}`];
}

type Step = { title: string; hint?: string; options: { label: string; value: number | string }[]; value?: number | string; onChange: (value: never) => void };

function Question({ title, hint, options, value, onChange }: Step) {
  /** Two columns, so a long list still fits on a phone without scrolling. */
  const long = options.length > 5;
  return (
    <fieldset className="min-h-80">
      <legend tabIndex={-1} className="heading outline-none">{title}</legend>
      {hint && <p className="mt-1 text-muted">{hint}</p>}
      <div className={`mt-4 grid gap-2 ${long ? "grid-cols-2" : ""}`}>
        {options.map((option) => (
          <label key={option.label} className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border py-2.5 transition-colors ${long ? "px-3 max-sm:text-sm sm:px-4" : "px-4"} has-focus-visible:outline-2 has-focus-visible:outline-brand ${value === option.value ? "border-brand bg-brand-soft font-semibold" : "border-line hover:border-brand"}`}>
            <input type="radio" name={title} checked={value === option.value} onChange={() => onChange(option.value as never)} className="sr-only" />
            {option.label}
            <span aria-hidden className={`${long ? "max-sm:hidden" : ""} size-4.5 shrink-0 rounded-full border-brand bg-white ${value === option.value ? "border-5" : "border-2 border-muted/40"}`} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** One question at a time, over the results page. Keeps the earlier answers when it is opened again. */
export function CardForm({ report, answers, onSubmit, onClose }: { report?: SavedReport; answers?: Answers; onSubmit: (answers: Answers) => void; onClose: () => void }) {
  const [draft, setDraft] = useState<Partial<Answers>>(answers ?? {});
  const [index, setIndex] = useState(0);
  const form = useRef<HTMLFormElement>(null);
  const moved = useRef(false);
  const set = (change: Partial<Answers>) => setDraft({ ...draft, ...change });

  /** Reads out the new question to screen readers. Not on opening, when the pop-up handles focus. */
  useEffect(() => {
    if (moved.current) form.current!.querySelector("legend")!.focus();
  }, [index]);

  const { age, income, work, deposit } = draft;
  const score = report ? report.data.score : draft.score;
  const steps: Step[] = [
    ...(report ? [] : [{
      title: "What is your CIBIL score?",
      hint: "Without your report, we can't check for overdue payments. If you have one, clear it before you apply.",
      options: SCORES,
      value: draft.score === null ? NO_SCORE : draft.score,
      onChange: (value: number | "unsure" | typeof NO_SCORE) => set({ score: value === NO_SCORE ? null : value }),
    }]),
    { title: "How old are you?", options: AGES, value: age, onChange: (value) => set({ age: value }) },
    { title: "What do you do?", options: WORK.map((label) => ({ label, value: label })), value: work, onChange: (value) => set({ work: value }) },
    { title: "What is your monthly income?", options: INCOMES, value: income, onChange: (value) => set({ income: value }) },
    {
      title: "How much could you keep in a fixed deposit?",
      hint: "Choose the most you can comfortably set aside. It stays yours and earns interest, but you usually can't take it out while the card is open.",
      options: DEPOSITS,
      value: deposit,
      onChange: (value) => set({ deposit: value }),
    },
  ];
  const step = steps[index];
  const answered = step.value !== undefined;
  const last = index === steps.length - 1;

  function go(to: number) {
    moved.current = true;
    setIndex(to);
  }

  return (
    <Modal title="Tell us a little about you" onClose={onClose}>
      {(close) => (
        <form
          ref={form}
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (!answered) return;
            if (!last) return go(index + 1);
            if (age === undefined || income === undefined || !work || deposit === undefined || score === undefined) return;
            onSubmit({ age, income, work, deposit, score });
            close();
          }}
        >
          <div>
            <p className="text-sm text-muted">Question {index + 1} of {steps.length}</p>
            <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
            </div>
          </div>
          {report && index === 0 && (
            <p className="rounded-xl bg-brand-soft px-4 py-3">{report.data.score === null ? "Your report shows you don't have a score yet." : `Your report shows a score of ${report.data.score}.`}</p>
          )}
          <Question key={step.title} {...step} />
          <div className="flex items-center justify-between gap-3">
            {index > 0 ? <button type="button" onClick={() => go(index - 1)} className="rounded-xl bg-brand-soft px-5 py-3 font-semibold text-brand hover:bg-brand/15">← Back</button> : <span />}
            <button disabled={!answered} className="rounded-xl bg-brand px-6 py-3 font-semibold text-white hover:bg-brand/90 disabled:cursor-not-allowed disabled:bg-line disabled:text-muted">{last ? "Show my cards" : "Next →"}</button>
          </div>
          <p className="text-center text-sm text-muted">Your answers aren&apos;t saved.</p>
        </form>
      )}
    </Modal>
  );
}
