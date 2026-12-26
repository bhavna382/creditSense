import { analyse, type Level } from "@/lib/analysis";
import type { CreditReport } from "@/lib/report";
import { DataTable } from "./data-table";
import { ScoreGauge } from "./score-gauge";

const BADGE: Record<Level, string> = {
  Fix: "bg-red-100 text-red-800",
  Watch: "bg-amber-100 text-amber-900",
  Good: "bg-green-100 text-green-800",
  "Not applicable": "bg-canvas text-muted",
};

export function AnalysisView({ report }: { report: CreditReport }) {
  const { summary, findings } = analyse(report);
  return (
    <article className="rounded-2xl border border-line bg-white px-5 py-8 md:px-10">
      <header className="text-center">
        {report.score !== null && <ScoreGauge score={report.score} />}
        <h2 className="mt-4 text-xl font-semibold text-balance">{summary}</h2>
      </header>

      {findings.map(({ factor, level, stats, lines, table }) => (
        <section key={factor} className="mt-8 border-t border-line pt-8">
          <h3 className="flex items-center gap-3 text-xl font-semibold">
            {factor}
            {level && <span className={`rounded-full px-2.5 py-0.5 text-sm ${BADGE[level]}`}>{level}</span>}
          </h3>
          {stats.length > 0 && (
            <dl className="mt-3 flex flex-wrap gap-x-10 gap-y-3">
              {stats.map(({ value, label }) => (
                <div key={label} className="flex flex-col-reverse">
                  <dt className="text-sm text-muted">{label}</dt>
                  <dd className="text-3xl font-bold tracking-tight">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          <p className="mt-3">{lines.join(" ")}</p>
          {table && <DataTable caption={factor} table={table} />}
        </section>
      ))}
    </article>
  );
}
