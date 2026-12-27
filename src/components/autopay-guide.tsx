import { autopayKey, isMarkedDone, nameOf, type Action } from "@/lib/actions";
import { isOpen } from "@/lib/analysis";
import { AI_NAME } from "@/lib/config";
import { setDone, type SavedReport } from "@/lib/store";
import { useAskAi } from "./ask-ai";

/** The same four steps for every lender, a tick box per account, and the chat for anyone who is stuck. */
export function AutopayGuide({ report, action, onClose }: { report: SavedReport; action: Action; onClose: () => void }) {
  const askAi = useAskAi();
  const { accounts, steps } = action;
  const done = report.done ?? [];

  function tick(name: string, isDone: boolean) {
    // Older versions marked every account at once. Split that up first, so the others keep their tick.
    if (done.includes("autopay")) {
      setDone(report.id, report.data.accounts.filter(isOpen).map((account) => autopayKey(nameOf(account))), true);
      setDone(report.id, ["autopay"], false);
    }
    setDone(report.id, [autopayKey(name)], isDone);
  }

  function ask() {
    // The last four digits stay out of the question.
    const which = accounts.length === 1 ? ` for my ${accounts[0].name.replace(/ \(\w+\)$/, "")}` : "";
    onClose();
    askAi(`I need help setting up autopay${which}.`);
  }

  return (
    <>
      <ol className="space-y-4">
        {steps.map(({ title, points }, index) => (
          <li key={title} className="flex gap-3">
            <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white">{index + 1}</span>
            <div className="min-w-0">
              <h3 className="font-semibold">{title}</h3>
              <ul className="mt-1 list-disc space-y-1 pl-4 marker:text-muted">
                {points.map((point) => <li key={point}>{point}</li>)}
              </ul>
            </div>
          </li>
        ))}
      </ol>
      <fieldset className="border-t border-line pt-4">
        <legend className="float-left w-full font-semibold">{accounts.length === 1 ? "Tick it when it's set up" : "Tick each one when it's set up"}</legend>
        <ul className="clear-both divide-y divide-line pt-1">
          {accounts.map(({ id, name }) => (
            <li key={id}>
              <label className="flex cursor-pointer items-center gap-3 py-2.5 hover:text-brand">
                <input type="checkbox" checked={isMarkedDone({ ...action, accounts: [{ id, name }] }, done)} onChange={(event) => tick(name, event.target.checked)} className="size-5 shrink-0 accent-brand" />
                {name}
              </label>
            </li>
          ))}
        </ul>
      </fieldset>
      <p className="rounded-xl bg-brand-soft px-4 py-3">
        Stuck?{" "}
        <button onClick={ask} className="font-semibold text-brand underline underline-offset-4">Ask the {AI_NAME}</button>
      </p>
    </>
  );
}
