import { expect, test } from "vitest";
import { formatWhen } from "./format";
import { canUndo, takenSteps } from "./progress";
import type { Dispute, PaymentDate, SavedReport } from "./store";

const at = (minute: number) => `2026-12-26T10:${String(minute).padStart(2, "0")}:00.000Z`;
const report = (extra: Partial<SavedReport>, date = "2026-12-25") => ({ data: { date }, ...extra }) as SavedReport;
const dispute = (extra: Partial<Dispute>) => ({ id: "d1", account: "Loan (1)", createdAt: at(3), ...extra }) as Dispute;
const titles = (input: Partial<Parameters<typeof takenSteps>[0]>) => takenSteps({ reports: [], dates: [], disputes: [], ...input }).map(({ title }) => title);

test("steps are newest first, and data saved before times were kept is skipped", () => {
  const dates = [{ account: "Loan (1)", kind: "due date", savedAt: at(5) }, { account: "Card (2)", kind: "due date" }] as PaymentDate[];
  expect(titles({ reports: [report({ fetchedAt: at(1), done: ["overdue"] })], dates, disputes: [dispute({})] })).toEqual(["Saved a due date", "Raised a dispute", "Checked your credit report"]);
});

test("the same report and carried-over actions count once", () => {
  const doneAt = { reminders: at(4) };
  const reports = [report({ fetchedAt: at(9), doneAt }, "2027-02-10"), report({ fetchedAt: at(6), doneAt }), report({ fetchedAt: at(1), doneAt })];
  expect(takenSteps({ reports, dates: [], disputes: [] }).map((step) => step.at)).toEqual([at(9), at(4), at(1)]);
});

test("autopay marked for several accounts at once is one step", () => {
  const doneAt = { "autopay:Loan (1)": at(2), "autopay:Card (2)": at(2), "autopay:Card (3)": at(7) };
  expect(takenSteps({ reports: [report({ doneAt })], dates: [], disputes: [] }).map(({ detail }) => detail)).toEqual(["Card (3)", "2 accounts"]);
});

test("only steps the user marked can be undone, and only for a day", () => {
  const [marked, fetched] = takenSteps({ reports: [report({ fetchedAt: at(1), doneAt: { overdue: at(2) } })], dates: [], disputes: [] });
  expect(marked.undo).toEqual(["overdue"]);
  expect(canUndo(marked, new Date("2026-12-27T10:01:00.000Z"))).toBe(true);
  expect(canUndo(marked, new Date("2026-12-27T10:03:00.000Z"))).toBe(false);
  expect(canUndo(fetched, new Date(at(3)))).toBe(false);
});

test("reading what hurts the score counts as a step, but never as a payment", () => {
  expect(titles({ reports: [report({ doneAt: { overdue: at(1), utilisation: at(2) } })] })).toEqual(["Reviewed your card use", "Reviewed your overdue payment"]);
});

test("a dispute is one step that shows how far it got", () => {
  expect(titles({ disputes: [dispute({ raisedOn: "2026-12-20" })] })).toEqual(["Raised a dispute"]);
  expect(titles({ disputes: [dispute({ raisedOn: "2026-12-20", result: "corrected" })] })).toEqual(["Got a mistake corrected"]);
  expect(titles({ disputes: [dispute({ result: "not changed" })] })).toEqual(["Got a dispute reply"]);
});

test("times say Today only for today", () => {
  const now = new Date(2026, 11, 26, 18);
  expect(formatWhen(new Date(2026, 11, 26, 15, 10).toISOString(), now)).toMatch(/^Today, 3:10/);
  expect(formatWhen(new Date(2026, 11, 20, 15, 10).toISOString(), now)).toMatch(/^20 Dec, 3:10/);
});
