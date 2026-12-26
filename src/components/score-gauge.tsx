import { bandOf, SCORE_BANDS } from "@/lib/analysis";

const [CX, CY, OUTER, INNER] = [200, 190, 160, 98];
const FILLS = ["var(--color-critical)", "var(--color-serious)", "var(--color-warning)", "var(--color-good)"];
const [MIN, MAX] = [300, 900];

/** Degrees from the left end of the arc. */
const turn = (score: number) => ((score - MIN) / (MAX - MIN)) * 180;
const point = (score: number, radius: number) => {
  const angle = ((180 - turn(score)) * Math.PI) / 180;
  return [CX + radius * Math.cos(angle), CY - radius * Math.sin(angle)].map((value) => value.toFixed(2)).join(" ");
};
const segment = (from: number, to: number) =>
  `M${point(from, OUTER)} A${OUTER} ${OUTER} 0 0 1 ${point(to, OUTER)} L${point(to, INNER)} A${INNER} ${INNER} 0 0 0 ${point(from, INNER)}Z`;

export function ScoreGauge({ score }: { score: number }) {
  const band = bandOf(score);
  return (
    <svg viewBox="0 0 400 290" role="img" aria-label={`Score ${score} out of ${MAX}, ${band.name}`} className="mx-auto w-full max-w-sm">
      {SCORE_BANDS.map(({ name, from, to }, index) => {
        const end = SCORE_BANDS[index + 1]?.from ?? MAX;
        const middle = (from + end) / 2;
        return (
          <g key={name} textAnchor="middle" className="fill-ink">
            <path d={segment(from, end)} fill={FILLS[index]} stroke="white" strokeWidth="4" />
            <g transform={`rotate(${turn(middle) - 90} ${CX} ${CY})`}>
              <text x={CX} y={CY - OUTER - 9} fontSize="14" fontWeight={name === band.name ? 800 : 500}>
                {name}
              </text>
              <text x={CX} y={CY - (OUTER + INNER) / 2 + 5} fontSize="13" fontWeight="600" fill={index === 0 ? "white" : undefined}>
                {from}–{to}
              </text>
            </g>
          </g>
        );
      })}
      <g className="fill-ink" transform={`rotate(${turn(score) - 90} ${CX} ${CY})`}>
        <path d={`M${CX - 7} ${CY} L${CX} ${CY - 122} L${CX + 7} ${CY}Z`} />
        <circle cx={CX} cy={CY} r="13" />
        <circle cx={CX} cy={CY} r="5" fill="white" />
      </g>
      <text x={CX} y="252" textAnchor="middle" fontSize="46" fontWeight="800" className="fill-ink">
        {score}
      </text>
      <text x={CX} y="278" textAnchor="middle" fontSize="16" className="fill-muted">
        {band.name}, out of {MAX}
      </text>
    </svg>
  );
}
