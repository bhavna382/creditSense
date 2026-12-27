import type { Cell, PaymentMark, Table } from "@/lib/analysis";
import { formatPercent } from "@/lib/format";

const MARK: Record<PaymentMark["status"], string> = {
  "on time": "bg-green-100 text-green-800",
  standard: "bg-green-100 text-green-800",
  late: "bg-critical text-white",
  unclear: "bg-amber-100 text-amber-900",
  "not reported": "text-muted",
};

/** Colours match the utilisation rule: up to 30%, up to 50%, above 50%. */
const meterStyle = (percent: number) =>
  percent > 50 ? ["bg-critical", "bg-red-100"] : percent > 30 ? ["bg-warning", "bg-amber-100"] : ["bg-good", "bg-green-100"];

const labelOf = ({ status, text }: PaymentMark) =>
  status === "late" && Number(text) ? `${text} days late` : status === "standard" ? "Standard: paid within 90 days" : status === "unclear" ? `${text}: a code we don't recognise` : status;

function CellContent({ cell }: { cell: Cell }) {
  if (typeof cell === "string") return cell;
  if ("percent" in cell) {
    const [fill, track] = meterStyle(cell.percent);
    return (
      <span className="flex min-w-40 items-center gap-3">
        <span className={`relative h-2.5 flex-1 rounded-full ${track}`}>
          <span className={`absolute inset-y-0 left-0 rounded-full ${fill}`} style={{ width: `${Math.min(cell.percent, 100)}%` }} />
          <span title="30% guideline" className="absolute -inset-y-1 left-[30%] w-0.5 bg-ink" />
        </span>
        <span className="w-14 text-right font-semibold">{formatPercent(cell.percent)}</span>
      </span>
    );
  }
  const label = labelOf(cell);
  return (
    <span title={label} className={`mx-auto flex h-7 w-8 items-center justify-center rounded text-sm font-semibold ${MARK[cell.status]}`}>
      <span aria-hidden>{cell.text}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

/** On a phone, twelve months fit only if each row's name sits above its squares. */
function PhoneMarks({ columns, rows }: Pick<Table, "columns" | "rows">) {
  return (
    <ul className="mt-4 divide-y divide-line border-y border-line md:hidden">
      {rows.map((row, rowIndex) => (
        <li key={rowIndex} className="py-3">
          <p className="flex justify-between gap-4 font-semibold">
            {columns.map(({ label, marks }, index) => {
              const cell = row[index];
              if (marks || typeof cell !== "string" || cell === "–") return null;
              return index === 0 ? <span key={label}>{cell}</span> : <span key={label} className="shrink-0">{cell} <span className="font-normal text-muted">{label.toLowerCase()}</span></span>;
            })}
          </p>
          <ul className="mt-2 grid grid-cols-12 gap-1 text-center">
            {columns.map(({ label, marks }, index) => {
              const cell = row[index];
              if (!marks) return null;
              const mark = typeof cell === "object" && "status" in cell ? cell : null;
              return (
                <li key={label}>
                  <span aria-hidden className="block text-xs text-muted">{label[0]}</span>
                  {mark && (
                    <>
                      <span aria-hidden className={`flex h-6 items-center justify-center rounded text-xs font-semibold tracking-tighter ${MARK[mark.status]}`}>{mark.text}</span>
                      <span className="sr-only">{label}: {labelOf(mark)}</span>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ul>
  );
}

export function DataTable({ caption, table: { columns, rows, total } }: { caption: string; table: Table }) {
  const cellClass = (index: number) =>
    `${columns[index].marks ? "w-[7%] min-w-9 px-0.5 text-center" : "px-3"} py-2 ${columns[index].right ? "text-right whitespace-nowrap" : ""} ${index === 0 ? "sticky left-0 min-w-36 bg-white pl-0" : ""}`;
  const legend = columns.some(({ marks }) => marks);

  return (
    <>
      {legend && <PhoneMarks columns={columns} rows={rows} />}
      <div className={`relative mt-4 overflow-x-auto ${legend ? "hidden md:block" : ""}`} tabIndex={0} role="region" aria-label={caption}>
        <table className="w-full text-left tabular-nums">
          <thead className="border-b-2 border-line text-sm text-muted">
            <tr>
              {columns.map(({ label }, index) => (
                <th key={label} scope="col" className={`${cellClass(index)} font-medium`}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map((cell, index) => (
                  <td key={index} className={cellClass(index)}>
                    <CellContent cell={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          {total && (
            <tfoot className="border-t-2 border-line font-semibold">
              <tr>
                {total.map((cell, index) => (
                  <td key={index} className={cellClass(index)}>
                    <CellContent cell={cell} />
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      {legend && <p className="mt-2 text-sm text-muted">✓ on time · red number = days late · STD = Standard, paid within 90 days · – not reported</p>}
    </>
  );
}
