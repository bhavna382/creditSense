import { APP_NAME } from "@/lib/config";
import { LINKS, RESOLVE_DAYS, track, type Tracker } from "@/lib/disputes";
import { formatDate } from "@/lib/format";
import { calendarLink, daysUntil, todayInIndia } from "@/lib/reminder";
import { deleteDispute, setDisputeResult, type Dispute } from "@/lib/store";
import { ConfirmButton } from "./confirm-button";
import { LINK } from "./section";

const SECONDARY = "rounded-xl border border-line bg-white px-4 py-2 font-semibold hover:border-brand";
const LABEL = { corrected: "text-green-800", "not changed": "text-red-700" };

const Official = ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href} target="_blank" rel="noreferrer" className={LINK}>{children}</a>;

/** CIBIL's own order for complaints, then the RBI Ombudsman: R23, R40. */
const Escalate = ({ by }: { by: string }) => (
  <>
    <li>Contact CIBIL&apos;s nodal officer, then its principal nodal officer. The details are on <Official href={LINKS.cibilEscalate}>CIBIL&apos;s complaints page</Official>.</li>
    <li>If that doesn&apos;t solve it, you may be able to complain to the <Official href={LINKS.ombudsman}>RBI Ombudsman</Official> for free. {by}</li>
  </>
);

function Advice({ state, deadline, ombudsmanBy }: Tracker) {
  if (state === "waiting") return null;
  const compensation = <Official href={LINKS.compensation}>₹100 for each extra day</Official>;
  return (
    <ul className="mt-4 list-disc space-y-2 border-t border-line pt-4 pl-5">
      {state === "corrected" && <li>Get a new report and check that the change is there.</li>}
      {state === "not changed" && <li>Read the reasons you were given. If there are none, ask for them.</li>}
      {state === "late" && <li>You may be owed {compensation}. Check the bank details you gave CIBIL.</li>}
      {state === "late" && <Escalate by={`Do it by ${formatDate(ombudsmanBy)}, or within 90 days of their last reply if that is later.`} />}
      {state === "not changed" && <Escalate by="Do it within 90 days of their last reply." />}
      {(state === "corrected" || state === "not changed") && <li>If the reply came after {formatDate(deadline)}, you may be owed {compensation}.</li>}
    </ul>
  );
}

/** The days left, or in red the days past the limit. The ring fills as the days go by. */
function Ring({ state, daysLeft }: { state: Tracker["state"]; daysLeft: number }) {
  const late = state === "late";
  const days = Math.abs(daysLeft);
  return (
    <p className={`relative flex size-26 shrink-0 flex-col items-center justify-center md:size-31 ${late ? "text-red-700" : "text-brand"}`}>
      <svg viewBox="0 0 100 100" aria-hidden fill="none" strokeWidth="8" className="absolute inset-0 -rotate-90">
        <circle cx="50" cy="50" r="46" className="stroke-line" />
        <circle cx="50" cy="50" r="46" pathLength={RESOLVE_DAYS} strokeDasharray={`${late ? RESOLVE_DAYS : RESOLVE_DAYS - daysLeft} ${RESOLVE_DAYS}`} className={late ? "stroke-critical" : "stroke-brand"} />
      </svg>
      <span className="text-3xl leading-none font-bold tracking-tight md:text-4xl">{days}</span>{" "}
      <span className="text-sm text-muted">{days === 1 ? "day" : "days"} {late ? "late" : "left"}</span>
    </p>
  );
}

export function DisputeCard({ dispute: { id, account, raisedOn, reference, result } }: { dispute: Dispute }) {
  const today = todayInIndia();
  const tracker = track({ raisedOn, result }, today);
  const { state, label, deadline } = tracker;
  const reminder = calendarLink(
    "CIBIL dispute: 30 days end today",
    `${account}. Raised on ${formatDate(raisedOn)}.${reference ? ` Dispute ID: ${reference}.` : ""} If you have no reply, open Disputes in ${APP_NAME} to see what to do next.`,
    deadline,
    true,
  );

  const buttons = result ? (
    <button onClick={() => setDisputeResult(id, undefined)} className="font-semibold text-brand hover:underline">Change the result</button>
  ) : (
    <>
      {state === "waiting" && <a href={reminder} target="_blank" rel="noreferrer" className="rounded-xl bg-brand px-4 py-2 font-semibold text-white hover:bg-brand/90">Remind me in Google Calendar</a>}
      <button onClick={() => setDisputeResult(id, "corrected")} className={SECONDARY}>It was corrected</button>
      <button onClick={() => setDisputeResult(id, "not changed")} className={SECONDARY}>It wasn&apos;t changed</button>
    </>
  );

  return (
    <li id={id} className="scroll-mt-4 rounded-2xl border border-line bg-white p-5 md:p-6">
      <div className="flex items-center gap-4 md:gap-7">
        {!result && <Ring state={state} daysLeft={daysUntil(deadline, today)} />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-x-6">
            <h3 className="text-xl font-semibold">{account}</h3>
            <ConfirmButton
              label="Remove"
              className="text-sm font-semibold text-red-700 hover:underline"
              title="Remove this dispute?"
              detail="Its countdown will be deleted here. Your dispute with CIBIL isn't affected."
              confirm="Remove"
              onConfirm={() => deleteDispute(id)}
            />
          </div>
          {result && <p className={`mt-1 text-3xl font-bold tracking-tight ${LABEL[result]}`}>{label}</p>}
          <p className="mt-1 text-muted md:text-lg">
            Raised on {formatDate(raisedOn)}. Day 30 is {formatDate(deadline)}.{reference && ` Dispute ID: ${reference}.`}
          </p>
          <div className="mt-4 hidden flex-wrap items-center gap-3 md:flex">{buttons}</div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3 md:hidden">{buttons}</div>
      <Advice {...tracker} />
    </li>
  );
}
