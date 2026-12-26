export const EMI_LIMITS = {
  amount: { min: 10_000, max: 1_00_00_000 },
  rate: { min: 0, max: 40 },
  months: { min: 3, max: 360 },
} as const;

export type Loan = { amount: number; /** Percent a year. */ rate: number; months: number };

export const isValid = (loan: Loan) =>
  Number.isInteger(loan.months) && (Object.keys(EMI_LIMITS) as (keyof Loan)[]).every((key) => loan[key] >= EMI_LIMITS[key].min && loan[key] <= EMI_LIMITS[key].max);

const EXAMPLE: Loan = { amount: 1_00_000, rate: 12, months: 12 };

/** Uses the example for any number that is missing or that we can't calculate with. */
export function startLoan(given: Record<string, string | string[] | undefined>): Loan {
  const loan = { ...EXAMPLE };
  for (const key of Object.keys(EXAMPLE) as (keyof Loan)[]) {
    const value = given[key] ? Number(given[key]) : NaN;
    if (isValid({ ...EXAMPLE, [key]: value })) loan[key] = value;
  }
  return loan;
}

/** The standard formula for equal monthly payments with interest on the falling balance. Lenders may round differently. */
export function calculateEmi({ amount, rate, months }: Loan) {
  const monthly = rate / 1200;
  const growth = (1 + monthly) ** months;
  const emi = monthly === 0 ? amount / months : (amount * monthly * growth) / (growth - 1);
  return { emi, interest: emi * months - amount, total: emi * months };
}
