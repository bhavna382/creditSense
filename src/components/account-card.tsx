import { LIMITS } from "@/lib/analysis";
import { formatLender, formatRupees } from "@/lib/format";
import type { Account } from "@/lib/report";
import { Icon, type IconName } from "./icons";

/** How much of a card's limit is used, or how much of a loan is paid off. */
function progressOf({ isCard, balance, creditLimit, highCredit }: Account) {
  if (isCard) {
    if (!creditLimit) return null;
    const percent = (balance * 100) / creditLimit;
    const colour = percent > LIMITS.utilisationFix ? "bg-critical" : percent > LIMITS.utilisationGood ? "bg-warning" : "bg-brand";
    return { percent, colour, text: `${Math.round(percent)}% of limit used` };
  }
  if (!highCredit || balance > highCredit) return null;
  const percent = ((highCredit - balance) * 100) / highCredit;
  return { percent, colour: "bg-brand", text: `${Math.round(percent)}% paid of ${formatRupees(highCredit)}` };
}

const Warning = ({ children }: { children: React.ReactNode }) => (
  <span className="mt-1.5 mr-1.5 inline-block rounded-full bg-red-100 px-2.5 py-0.5 text-sm font-semibold text-red-800">{children}</span>
);

/** Soft blue until it is done, then green with a tick. It can still be opened to change it. */
export function CardButton({ icon, done, label, onClick, children }: { icon: IconName; done?: boolean; label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 font-semibold whitespace-nowrap transition-colors ${done ? "bg-green-100 text-green-800 hover:bg-green-200" : "bg-brand-soft text-brand hover:bg-brand hover:text-white"}`}
    >
      <Icon name={done ? "check" : icon} className="size-[18px]" />
      {children}
    </button>
  );
}

/** One loan or credit card: what it is, where it stands, and the buttons passed as `children`. */
export function AccountCard({ account, note, children }: { account: Account; note?: string; children: React.ReactNode }) {
  const { lender, type, numberEnding, isCard, balance, overdue, creditLimit, emi } = account;
  const progress = progressOf(account);
  const aside = isCard ? (creditLimit ? `Limit ${formatRupees(creditLimit)}` : null) : emi ? `EMI ${formatRupees(emi)}` : null;

  return (
    <li className="grid gap-x-8 gap-y-4 rounded-2xl border border-line bg-white p-5 lg:grid-cols-[17rem_minmax(0,1fr)_16rem] lg:items-center">
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand"><Icon name={isCard ? "card" : "bank"} /></span>
        <div className="min-w-0">
          <h2 className="subheading leading-snug break-words">{formatLender(lender)}</h2>
          <p className="text-sm text-muted">{type[0] + type.slice(1).toLowerCase()} · {numberEnding}</p>
          {overdue > 0 && <Warning>{formatRupees(overdue)} overdue</Warning>}
          {isCard && progress && progress.percent > LIMITS.utilisationFix && <Warning>High use</Warning>}
        </div>
      </div>

      <div className="lg:w-[85%]">
        <p className="flex flex-wrap items-baseline justify-between gap-x-4">
          <span className="text-xl font-bold">{formatRupees(balance)} <span className="text-base font-medium">{isCard ? "used" : "left"}</span></span>
          {aside && <span className="text-muted">{aside}</span>}
        </p>
        {progress && (
          <>
            <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-line">
              <div className={`h-full rounded-full ${progress.colour}`} style={{ width: `${Math.min(progress.percent, 100)}%` }} />
            </div>
            <p className="mt-1.5 text-sm text-muted">{progress.text}</p>
          </>
        )}
        {note && <p className="mt-1.5 text-sm font-medium text-red-800">{note}</p>}
      </div>

      <div className="grid grid-cols-2 gap-2">{children}</div>
    </li>
  );
}
