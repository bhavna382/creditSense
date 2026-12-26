import { bandOf, SCORE_BANDS } from "@/lib/analysis";

const [CX, CY, RADIUS] = [60, 62, 48];
const COLOURS = ["var(--color-critical)", "var(--color-serious)", "var(--color-warning)", "var(--color-good)"];
const [MIN, MAX] = [300, 900];

/** Where a score sits on the arc, which runs from left to right. */
const point = (score: number) => {
  const angle = (1 - (score - MIN) / (MAX - MIN)) * Math.PI;
  return `${(CX + RADIUS * Math.cos(angle)).toFixed(2)} ${(CY - RADIUS * Math.sin(angle)).toFixed(2)}`;
};

export function ScoreGauge({ score }: { score: number }) {
  const band = bandOf(score);
  return (
    <svg viewBox="4 6 112 70" role="img" aria-label={`Score ${score} out of ${MAX}, ${band.name}`} className="mx-auto w-full max-w-80">
      {SCORE_BANDS.map(({ name, from }, index) => (
        <path key={name} d={`M${point(from)} A${RADIUS} ${RADIUS} 0 0 1 ${point(SCORE_BANDS[index + 1]?.from ?? MAX)}`} fill="none" stroke={COLOURS[index]} strokeWidth="12" />
      ))}
      <text x={CX} y="60" textAnchor="middle" fontSize="25" fontWeight="700" letterSpacing="-0.5" className="fill-ink">{score}</text>
      <text x={CX} y="72" textAnchor="middle" fontSize="8" className="fill-muted">{band.name}, out of {MAX}</text>
    </svg>
  );
}
