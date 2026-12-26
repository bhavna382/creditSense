export const EMI_LIMITS = {
  amount: { min: 10_000, max: 1_00_00_000 },
  rate: { min: 0, max: 40 },
  months: { min: 3, max: 360 },
} as const;

export type Loan = { amount: number; /** Percent a year. */ rate: number; months: number };

export const isValid = (loan: Loan) =>
  Number.isInteger(loan.months) && (Object.keys(EMI_LIMITS) as (keyof Loan)[]).every((key) => loan[key] >= EMI_LIMITS[key].min && loan[key] <= EMI_LIMITS[key].max);

/** The standard formula for equal monthly payments with interest on the falling balance. Lenders may round differently. */
export function calculateEmi({ amount, rate, months }: Loan) {
  const monthly = rate / 1200;
  const growth = (1 + monthly) ** months;
  const emi = monthly === 0 ? amount / months : (amount * monthly * growth) / (growth - 1);
  return { emi, interest: emi * months - amount, total: emi * months };
}

/** The same loan over a year less, as chosen, and a year more, where allowed. */
export const compareLengths = (loan: Loan) =>
  [-12, 0, 12]
    .map((change) => ({ ...loan, months: loan.months + change }))
    .filter(isValid)
    .map((option) => ({ months: option.months, ...calculateEmi(option) }));
