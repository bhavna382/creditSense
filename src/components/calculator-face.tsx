export type Mood = "happy" | "unsure" | "worried" | "asleep";

const MOUTHS: Record<Mood, string> = {
  happy: "M34 34 Q48 50 62 34",
  unsure: "M38 40 H58",
  worried: "M36 44 Q48 33 60 44",
  asleep: "M44 41 Q48 45 52 41",
};

/** Only decoration: the text beside it says the same thing. */
export const CalculatorFace = ({ mood }: { mood: Mood }) => (
  <svg aria-hidden viewBox="0 0 96 56" className="h-16 w-28 shrink-0 text-ink">
    <g fill="var(--color-serious)" opacity="0.55">
      <ellipse cx="15" cy="34" rx="8" ry="5" />
      <ellipse cx="81" cy="34" rx="8" ry="5" />
    </g>
    <g fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round">
      {mood === "asleep" ? <path d="M21 22 Q28 28 35 22 M61 22 Q68 28 75 22" /> : (
        <g fill="currentColor" stroke="none">
          <circle cx="28" cy="20" r="6.5" />
          <circle cx="68" cy="20" r="6.5" />
          <g fill="white"><circle cx="30.5" cy="17.5" r="2.2" /><circle cx="70.5" cy="17.5" r="2.2" /></g>
        </g>
      )}
      <path d={MOUTHS[mood]} />
    </g>
  </svg>
);
