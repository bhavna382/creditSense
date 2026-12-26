import type { DemoUserId } from "./demo-users";
import type { CreditReport } from "./report";

/** Long enough to see what is happening, since the demo report arrives instantly. */
const MIN_WAIT_MS = 1500;

/** Only call this after the user has agreed. Pass a date to ask for a report newer than that. */
export async function requestReport(userId: DemoUserId, after?: string): Promise<CreditReport> {
  const [response] = await Promise.all([
    fetch("/api/report", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId, consent: true, after }) }),
    new Promise((resolve) => setTimeout(resolve, MIN_WAIT_MS)),
  ]);
  const body = await response.json();
  if (!response.ok) throw new Error(body.error);
  return body;
}
