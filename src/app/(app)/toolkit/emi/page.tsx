import { EmiCalculator } from "@/components/emi-calculator";
import { startLoan } from "@/lib/emi";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** A button in the chat can fill in the amount, rate and months through the link. */
export default async function EmiPage({ searchParams }: Props) {
  const start = startLoan(await searchParams);
  return <EmiCalculator key={JSON.stringify(start)} start={start} />;
}
