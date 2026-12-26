"use client";

import { useState } from "react";
import { LINK, PageTitle, Section } from "@/components/section";
import { DataTable } from "@/components/data-table";
import { KFS, LOANS } from "@/lib/basics";
import { calculateEmi, compareLengths, EMI_LIMITS, isValid, type Loan } from "@/lib/emi";
import { formatRupees, plural } from "@/lib/format";

const FIELDS: { key: keyof Loan; label: string; step: number; sliderMax: number }[] = [
  { key: "amount", label: "Loan amount (₹)", step: 10000, sliderMax: 50_00_000 },
  { key: "rate", label: "Interest rate (% a year)", step: 0.1, sliderMax: 40 },
  { key: "months", label: "Length (months)", step: 1, sliderMax: 360 },
];

function Result({ loan }: { loan: Loan }) {
  const { emi, interest, total } = calculateEmi(loan);
  const share = (loan.amount * 100) / total;
  return (
    <div>
      <p className="text-muted">You would pay each month</p>
      <p className="text-5xl font-bold tracking-tight">{formatRupees(emi)}</p>
      <div aria-hidden className="mt-6 flex h-4 gap-0.5 overflow-hidden rounded-full">
        <span className="bg-brand" style={{ width: `${share}%` }} />
        <span className="flex-1 bg-warning" />
      </div>
      <dl className="mt-4 space-y-2">
        {[
          ["bg-brand", "Loan amount", loan.amount],
          ["bg-warning", "Total interest", interest],
          ["", "Total you pay back", total],
        ].map(([colour, label, value]) => (
          <div key={label} className={`flex justify-between gap-4 ${colour ? "" : "border-t border-line pt-2 font-semibold"}`}>
            <dt className="flex items-center gap-2">{colour && <span aria-hidden className={`size-3 rounded-sm ${colour}`} />}{label}</dt>
            <dd className="font-semibold tabular-nums">{formatRupees(Number(value))}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function EmiPage() {
  const [text, setText] = useState<Record<keyof Loan, string>>({ amount: "300000", rate: "12", months: "36" });
  const loan: Loan = { amount: Number(text.amount), rate: Number(text.rate), months: Number(text.months) };
  const valid = isValid(loan) && text.rate !== "";

  return (
    <>
      <PageTitle title="What will a loan really cost?">See the monthly payment and the total interest before you borrow.</PageTitle>
      <Section title="Your loan">
        <div className="grid gap-x-16 gap-y-8 md:grid-cols-2">
          <div className="space-y-6">
            {FIELDS.map(({ key, label, step, sliderMax }) => (
              <div key={key}>
                <label className="flex items-center justify-between gap-4 font-medium">
                  {label}
                  <input
                    type="number"
                    inputMode="decimal"
                    value={text[key]}
                    min={EMI_LIMITS[key].min}
                    max={EMI_LIMITS[key].max}
                    step={key === "months" ? 1 : "any"}
                    onChange={(event) => setText({ ...text, [key]: event.target.value })}
                    className="w-36 rounded-xl border border-line px-3 py-2 text-right font-semibold"
                  />
                </label>
                <input
                  type="range"
                  aria-label={label}
                  value={loan[key] || EMI_LIMITS[key].min}
                  min={EMI_LIMITS[key].min}
                  max={sliderMax}
                  step={step}
                  onChange={(event) => setText({ ...text, [key]: event.target.value })}
                  className="mt-2 w-full accent-brand"
                />
              </div>
            ))}
          </div>
          <div aria-live="polite">
            {valid ? <Result loan={loan} /> : <p className="text-red-700">Enter an amount from ₹10,000 to ₹1 crore, a rate up to 40%, and a length from 3 to 360 whole months.</p>}
          </div>
        </div>
        <p className="text-sm text-muted">This is an estimate. It leaves out processing fees, insurance and other charges, and assumes the rate stays the same.</p>
      </Section>

      {valid && (
        <Section title="A shorter loan costs less">
          <p>The EMI is higher, but you pay less interest in total. Choose the shortest loan whose EMI you can pay comfortably every month.</p>
          <DataTable
            caption="Cost by loan length"
            table={{
              columns: [{ label: "Length" }, { label: "EMI", right: true }, { label: "Total interest", right: true }, { label: "Total cost", right: true }],
              rows: compareLengths(loan).map(({ months, emi, interest, total }) => [
                `${plural(months, "month")}${months === loan.months ? " (yours)" : ""}`,
                formatRupees(emi),
                formatRupees(interest),
                formatRupees(total),
              ]),
            }}
          />
        </Section>
      )}

      <Section band title="Before you sign">
        <p>
          Ask the lender for the <a href={KFS.url} target="_blank" rel="noreferrer" className={LINK}>{KFS.name}</a>. RBI rules say lenders must give it to you before you sign for a loan like the ones below. It shows the APR, which is the yearly cost with interest and charges together. Compare loans by APR, not by EMI.
        </p>
      </Section>

      <Section title="The main kinds of loan">
        <dl className="divide-y divide-line border-y border-line">
          {LOANS.map(({ title, detail, link, url }) => (
            <div key={title} className="grid gap-x-8 gap-y-1 py-4 md:grid-cols-[10rem_1fr_auto]">
              <dt className="text-lg font-semibold">{title}</dt>
              <dd>{detail}</dd>
              <dd><a href={url} target="_blank" rel="noreferrer" className={LINK}>{link}</a></dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-muted">The links are examples of official pages, not recommendations. We earn nothing from them.</p>
      </Section>
    </>
  );
}
