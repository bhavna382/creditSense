import Link from "next/link";
import { Basics } from "@/components/basics";
import { EDGE } from "@/components/section";

export default function BasicsPage() {
  return (
    <>
      <Basics />
      <p className={`${EDGE} pb-10`}>
        <Link href="/toolkit/cards" className="inline-block rounded-xl bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand/90">Find a card to start with</Link>
      </p>
    </>
  );
}
