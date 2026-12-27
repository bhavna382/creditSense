import Link from "next/link";
import { markChecked, type SavedReport } from "@/lib/store";

const BUTTON = "flex-1 rounded-xl px-3 py-2.5 text-center font-semibold whitespace-nowrap sm:px-5";

export function ErrorCheck({ report: { id, checked } }: { report: SavedReport }) {
  return (
    <section id="error-check" aria-labelledby="error-check-title" className={`scroll-mt-4 rounded-2xl border px-5 py-4 md:px-8 ${checked ? "border-line bg-white" : "border-brand/30 bg-brand-soft"}`}>
      <div className="flex flex-col gap-x-8 gap-y-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 id="error-check-title" className="inline font-semibold">Does anything look wrong?</h2>{" "}
          <p className="inline text-muted">{checked ? "You've checked this report. You can still raise a dispute if you spot something." : "Check this before you pay anything."}</p>
        </div>
        <div className="flex shrink-0 gap-3">
          {!checked && <button onClick={() => markChecked(id)} className={`${BUTTON} bg-brand text-white hover:bg-brand/90`}>It all looks right</button>}
          <Link href="/home/disputes" className={`${BUTTON} text-brand ${checked ? "bg-brand-soft hover:bg-brand/15" : "bg-white hover:bg-white/60"}`}>Raise a dispute</Link>
        </div>
      </div>
    </section>
  );
}
