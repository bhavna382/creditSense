import type { DemoUserId } from "@/lib/demo-users";
import type { CreditReport } from "@/lib/report";
import { toCreditReport } from "./mapper";
import ananyaLater from "./mock/ananya-later.json";
import ananya from "./mock/ananya.json";
import kabir from "./mock/kabir.json";
import rahul from "./mock/rahul.json";

/** Oldest first. */
const MOCK_RESPONSES: Record<DemoUserId, unknown[]> = {
  rahul: [rahul],
  ananya: [ananya, ananyaLater],
  kabir: [kabir],
};

/**
 * Gets a report from the bureau. To go live, replace the body with the
 * partner's API call. Pass the date of the last report to get a newer one.
 */
export async function fetchReport(userId: DemoUserId, after = ""): Promise<CreditReport> {
  const reports = MOCK_RESPONSES[userId].map(toCreditReport);
  return reports.find((report) => report.date > after) ?? reports[reports.length - 1];
}
