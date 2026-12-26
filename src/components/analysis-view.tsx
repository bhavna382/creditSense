import { analyse, type Finding, type Level } from "@/lib/analysis";
import type { CreditReport } from "@/lib/report";
import { DataTable } from "./data-table";
import { Icon, type IconName } from "./icons";
import { ScoreGauge } from "./score-gauge";

const BADGE: Record<Level, string> = {
  Fix: "bg-red-100 text-red-800",
  Watch: "bg-amber-100 text-amber-900",
  Good: "bg-green-100 text-green-800",
  "Not applicable": "bg-canvas text-muted",
};
const ICONS: Record<string, IconName> = {
  "Payment history": "calendar",
  "Credit utilisation": "pie",
  "Credit enquiries": "search",
  "Age of credit": "clock",
  "Total debt": "rupee",
};
const BOX = "rounded-2xl border border-line bg-white p-5 md:p-8";
const idOf = (title: string) => title.toLowerCase().replaceAll(" ", "-");

const Badge = ({ level }: { level: Level }) => <span className={`rounded-full px-2.5 py-0.5 text-sm font-semibold whitespace-nowrap ${BADGE[level]}`}>{level}</span>;

export const Stats = ({ stats, small }: { stats: { label: string; value: string }[]; small?: boolean }) => (
  <dl className={small ? "mt-3 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-5" : "mt-5 flex flex-wrap gap-x-10 gap-y-3"}>
    {stats.map(({ value, label }) => (
      <div key={label} className="flex flex-col-reverse justify-end">
        <dt className="text-sm text-muted">{label}</dt>
        <dd className={small ? "font-semibold" : "text-3xl font-bold tracking-tight"}>{value}</dd>
      </div>
    ))}
  </dl>
);

/** One topic of the report in its own box. The tiles at the top link to its id. */
export const Factor = ({ title, icon, level, children }: { title: string; icon: IconName; level?: Level; children: React.ReactNode }) => (
  <section id={idOf(title)} aria-labelledby={`${idOf(title)}-title`} className={`${BOX} scroll-mt-4`}>
    <div className="flex items-center gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand"><Icon name={icon} /></span>
      <h2 id={`${idOf(title)}-title`} className="heading flex-1">{title}</h2>
      {level && <Badge level={level} />}
    </div>
    {children}
  </section>
);

/** Where the user stands on each score factor. Total debt has no level, because it isn't one. */
const Tiles = ({ findings }: { findings: Finding[] }) => (
  <nav aria-label="Jump to a part of the report">
    <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {findings.map(({ factor, level }) => level && (
        <li key={factor}>
          <a href={`#${idOf(factor)}`} className="flex h-full flex-col rounded-2xl border border-line bg-white p-4 transition-colors hover:border-brand">
            <span className="flex flex-wrap items-center justify-between gap-2"><Icon name={ICONS[factor]} className="size-6 text-brand" /><Badge level={level} /></span>
            <span className="mt-3 leading-snug font-semibold">{factor}</span>
          </a>
        </li>
      ))}
    </ul>
  </nav>
);

/** `about` goes under the summary, `check` after the tiles, and `children` after the last factor. */
export function AnalysisView({ report, about, check, children }: { report: CreditReport; about?: React.ReactNode; check?: React.ReactNode; children?: React.ReactNode }) {
  const { summary, findings } = analyse(report);
  return (
    <article className="space-y-4">
      <header className={`${BOX} flex flex-col items-center gap-x-12 gap-y-4 md:flex-row`}>
        {report.score !== null && <div className="w-full max-w-60 shrink-0"><ScoreGauge score={report.score} /></div>}
        <div className="space-y-2 text-center md:text-left">
          <h2 className="heading text-balance">{summary}</h2>
          {about}
        </div>
      </header>
      <Tiles findings={findings} />
      {check}

      {findings.map(({ factor, level, stats, lines, advice, table }) => (
        <Factor key={factor} title={factor} icon={ICONS[factor]} level={level}>
          {stats.length > 0 && <Stats stats={stats} />}
          <p className="mt-3">{lines.filter((line) => line !== advice).join(" ")}</p>
          {advice && <p className="mt-4 border-l-4 border-brand bg-brand-soft px-4 py-3"><strong className="font-semibold">What to do:</strong> {advice}</p>}
          {table && <DataTable caption={factor} table={table} />}
        </Factor>
      ))}
      {children}
    </article>
  );
}
