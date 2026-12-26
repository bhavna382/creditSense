"use client";

import { useState } from "react";
import { Modal } from "@/components/modal";
import { WORK, type Answers } from "@/lib/cards";
import type { SavedReport } from "@/lib/store";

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

/** Shown over the results page. Keeps the earlier answers when it is opened again. */
export function CardForm({ report, answers, onSubmit, onClose }: { report?: SavedReport; answers?: Answers; onSubmit: (answers: Answers) => void; onClose: () => void }) {
  const [draft, setDraft] = useState<Partial<Answers>>(answers ?? {});
  const set = (change: Partial<Answers>) => setDraft({ ...draft, ...change });

  const { income, work, deposit } = draft;
  const score = report ? report.data.score : draft.score;
  const complete = income !== undefined && work && deposit !== undefined && score !== undefined;

  return (
    <Modal title="Tell us a little about you" onClose={onClose}>
      {(close) => (
        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (!complete) return;
            onSubmit({ income, work, deposit, score });
            close();
          }}
        >
          {report ? (
            <p className="rounded-xl bg-brand-soft px-4 py-3">{report.data.score === null ? "Your report shows you don't have a score yet." : `Your report shows a score of ${report.data.score}.`}</p>
          ) : (
            <Question
              title="What is your CIBIL score?"
              hint="Without your report, we can't check for overdue payments. If you have one, clear it before you apply."
              options={SCORES}
              value={draft.score === null ? 0 : draft.score}
              onChange={(value: number) => set({ score: value || null })}
            />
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
          <div className="border-t border-line pt-5">
            <button disabled={!complete} className="w-full rounded-xl bg-brand px-5 py-3 font-semibold text-white hover:bg-brand/90 disabled:cursor-not-allowed disabled:bg-line disabled:text-muted">Show my cards</button>
            <p className="mt-3 text-center text-sm text-muted">{complete ? "Your answers aren't saved." : "Answer every question to continue. Your answers aren't saved."}</p>
          </div>
        </form>
      )}
    </Modal>
  );
}
