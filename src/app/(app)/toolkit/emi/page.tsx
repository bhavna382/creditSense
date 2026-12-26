"use client";

import { useState } from "react";
import { CalculatorFace, type Mood } from "@/components/calculator-face";
import { DataTable } from "@/components/data-table";
import { EDGE, PageTitle, Section } from "@/components/section";
import { calculateEmi, compareLengths, isValid, type Loan } from "@/lib/emi";
import { formatRupees, plural } from "@/lib/format";

const AMOUNTS = [["₹50,000", "50000"], ["₹1 lakh", "100000"], ["₹5 lakh", "500000"]];
const UNITS = ["years", "months"] as const;

const KEY = "rounded-2xl bg-white p-4";
const INPUT = "min-w-0 rounded-xl border border-line bg-canvas px-3 py-1.5 text-2xl font-bold tabular-nums hover:border-brand";
const ROW = `${KEY} flex flex-wrap items-center justify-between gap-x-4 gap-y-2`;
const ROUND = "flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-2xl font-semibold text-brand hover:bg-brand hover:text-white";

/** Keeps digits and at most one decimal point. */
const toDecimal = (text: string) => text.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1");

const moodFor = (interest: number, amount: number): Mood => (interest < amount * 0.25 ? "happy" : interest < amount * 0.6 ? "unsure" : "worried");

export default function EmiPage() {
  const [amount, setAmount] = useState("100000");
  const [typing, setTyping] = useState(false);
  const [rate, setRate] = useState("12");
  const [length, setLength] = useState("1");
  const [unit, setUnit] = useState<(typeof UNITS)[number]>("years");

  const months = unit === "years" ? Math.round(Number(length) * 12) : Number(length);
  const loan: Loan = { amount: Number(amount), rate: Number(rate), months };
  const result = rate !== "" && isValid(loan) ? calculateEmi(loan) : null;

  const stepRate = (change: number) => setRate(String(Math.min(40, Math.max(0, Math.round((Number(rate) + change) * 10) / 10))));
  function changeUnit(next: typeof unit) {
    if (next === unit) return;
    setUnit(next);
    if (length) setLength(String(next === "months" ? months : Number((months / 12).toFixed(2))));
  }

  return (
    <>
      <PageTitle title="What will a loan really cost?">Type in the numbers and see what you would pay each month.</PageTitle>

      <div className={`${EDGE} grid items-center gap-x-16 gap-y-10 py-10 xl:grid-cols-[3fr_2fr]`}>
        <div className="rounded-[2.25rem] bg-brand p-4 shadow-[0_10px_0_#1a3798] sm:p-6">
          <div aria-live="polite" className="flex min-h-36 flex-wrap items-center justify-center gap-x-6 gap-y-2 rounded-3xl bg-brand-soft p-5 text-center sm:justify-between sm:text-left">
            {result ? (
              <p>
                <span className="block text-muted">You pay each month</span>
                <span className="text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">{formatRupees(result.emi)}</span>
              </p>
            ) : (
              <p className="max-w-xs">Enter ₹10,000 to ₹1 crore, a rate up to 40%, and 3 months to 30 years.</p>
            )}
            <CalculatorFace mood={result ? moodFor(result.interest, loan.amount) : "asleep"} />
          </div>

          <div className="mt-4 space-y-4">
            <div className={KEY}>
              <label className="block">
                <span className="text-muted">How much do you want to borrow?</span>
                <span className="mt-1 flex items-center gap-2 text-2xl font-bold">
                  ₹
                  {/* Commas appear after typing, so the cursor doesn't jump. */}
                  <input
                    inputMode="numeric"
                    value={typing || !amount ? amount : Number(amount).toLocaleString("en-IN")}
                    onFocus={() => setTyping(true)}
                    onBlur={() => setTyping(false)}
                    onChange={(event) => setAmount(event.target.value.replace(/\D/g, "").slice(0, 9))}
                    className={`${INPUT} w-full`}
                  />
                </span>
              </label>
              <div className="mt-3 flex flex-wrap gap-2">
                {AMOUNTS.map(([label, value]) => (
                  <button key={value} aria-pressed={amount === value} onClick={() => setAmount(value)} className="rounded-full bg-brand-soft px-4 py-1.5 font-semibold text-brand aria-pressed:bg-brand aria-pressed:text-white">
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className={ROW}>
              <label htmlFor="rate" className="text-muted">Interest a year</label>
              <div className="flex items-center gap-2">
                <button aria-label="Lower the rate by 0.5%" onClick={() => stepRate(-0.5)} className={ROUND}>−</button>
                <span className="flex items-center gap-1 text-2xl font-bold">
                  <input id="rate" inputMode="decimal" value={rate} onChange={(event) => setRate(toDecimal(event.target.value).slice(0, 5))} className={`${INPUT} w-24 text-center`} />%
                </span>
                <button aria-label="Raise the rate by 0.5%" onClick={() => stepRate(0.5)} className={ROUND}>+</button>
              </div>
            </div>

            <div className={ROW}>
              <label htmlFor="length" className="text-muted">Time to repay</label>
              <div className="flex items-center gap-2">
                <input id="length" inputMode="decimal" value={length} onChange={(event) => setLength(toDecimal(event.target.value).slice(0, 5))} className={`${INPUT} w-24 text-center`} />
                <div role="group" aria-label="Unit" className="flex rounded-full bg-brand-soft p-1">
                  {UNITS.map((name) => (
                    <button key={name} aria-pressed={unit === name} onClick={() => changeUnit(name)} className="rounded-full px-3 py-1.5 font-semibold text-brand aria-pressed:bg-brand aria-pressed:text-white">
                      {name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {result && (
          <div>
            <p className="text-2xl font-bold tracking-tight text-balance">For every ₹100 you borrow, you pay back {formatRupees((result.total / loan.amount) * 100)}.</p>
            <div aria-hidden className="mt-5 flex h-5 gap-0.5 overflow-hidden rounded-full">
              <span className="bg-brand" style={{ width: `${(loan.amount * 100) / result.total}%` }} />
              <span className="flex-1 bg-warning" />
            </div>
            <dl className="mt-5 space-y-3">
              {[
                ["bg-brand", "You borrow", loan.amount],
                ["bg-warning", "Interest", result.interest],
                ["", "You pay back", result.total],
              ].map(([colour, label, value]) => (
                <div key={label} className={`flex justify-between gap-4 text-lg ${colour ? "" : "border-t border-line pt-3 font-semibold"}`}>
                  <dt className="flex items-center gap-2">{colour && <span aria-hidden className={`size-3 rounded-full ${colour}`} />}{label}</dt>
                  <dd className="font-semibold tabular-nums">{formatRupees(Number(value))}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 text-sm text-muted">This is an estimate. It leaves out fees and insurance, and assumes the rate stays the same.</p>
          </div>
        )}
      </div>

      {result && (
        <Section title="What if you repay faster or slower?">
          <p>A shorter loan has a higher EMI but costs less in total. Choose the shortest one you can pay comfortably every month.</p>
          <DataTable
            caption="Cost by loan length"
            table={{
              columns: [{ label: "Length" }, { label: "EMI", right: true }, { label: "Interest", right: true }, { label: "Total", right: true }],
              rows: compareLengths(loan).map((option) => [
                `${plural(option.months, "month")}${option.months === months ? " (yours)" : ""}`,
                formatRupees(option.emi),
                formatRupees(option.interest),
                formatRupees(option.total),
              ]),
            }}
          />
        </Section>
      )}
    </>
  );
}
