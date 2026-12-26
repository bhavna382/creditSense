import { AVOID, BASICS_LINKS, FACTORS, FIRST_STEPS, HELPS } from "@/lib/basics";
import { SCORE_BANDS } from "@/lib/analysis";
import { OfficialLinks, PageTitle, Section } from "./section";

const BAND_COLOURS = ["bg-critical text-white", "bg-serious", "bg-warning", "bg-good"];

function MarkedList({ title, mark, colour, items }: { title: string; mark: string; colour: string; items: string[] }) {
  return (
    <div>
      <h3 className="text-lg font-semibold">{title}</h3>
      <ul className="mt-2 space-y-2">
        {items.map((item) => (
          <li key={item} className="flex gap-3"><span aria-hidden className={`font-bold ${colour}`}>{mark}</span>{item}</li>
        ))}
      </ul>
    </div>
  );
}

/** The same guide on its own page and in the "I'm new to credit" chat. Facts: R1 to R6, R13, R17, R19. */
export function Basics() {
  return (
    <>
      <PageTitle title="Credit scores, from the start">
        A credit score is a number that shows lenders how you have handled borrowed money. A better one can make it easier to get a loan or card.
      </PageTitle>

      <Section title="What the number means">
        <p>A CIBIL score runs from 300 to 900. Having no score is not a bad score. It only means there isn&apos;t enough history yet.</p>
        <ol aria-label="Score ranges" className="flex gap-0.5 overflow-hidden rounded-xl text-center">
          {SCORE_BANDS.map(({ name, from, to }, index) => (
            <li key={name} style={{ flexGrow: to - from }} className={`basis-0 px-1 py-3 ${BAND_COLOURS[index]}`}>
              <span className="block text-sm font-bold sm:text-base">{name}</span>
              <span className="text-xs sm:text-sm">{from}–{to}</span>
            </li>
          ))}
        </ol>
        <p className="text-sm text-muted">CIBIL doesn&apos;t publish official names for these ranges, and each lender has its own rules.</p>
      </Section>

      <Section band title="What shapes your score">
        <dl className="grid gap-x-12 gap-y-6 md:grid-cols-2">
          {FACTORS.map(({ title, detail }) => (
            <div key={title} className="border-l-4 border-brand pl-4">
              <dt className="text-lg font-semibold">{title}</dt>
              <dd>{detail}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title="A safe way to start">
        <ol>
          {FIRST_STEPS.map(({ title, detail }, index) => (
            <li key={title} className="relative flex gap-5 pb-7 last:pb-0">
              {index < FIRST_STEPS.length - 1 && <span aria-hidden className="absolute top-9 bottom-0 left-[1.0625rem] w-0.5 bg-line" />}
              <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand font-semibold text-white">{index + 1}</span>
              <span><span className="block pt-1 text-lg font-semibold">{title}</span>{detail}</span>
            </li>
          ))}
        </ol>
      </Section>

      <Section band title="Habits that matter">
        <div className="grid gap-8 md:grid-cols-2">
          <MarkedList title="What helps" mark="✓" colour="text-green-800" items={HELPS} />
          <MarkedList title="What to avoid" mark="✕" colour="text-red-700" items={AVOID} />
        </div>
      </Section>

      <Section title="Official places to learn more">
        <OfficialLinks links={BASICS_LINKS} />
      </Section>
    </>
  );
}
