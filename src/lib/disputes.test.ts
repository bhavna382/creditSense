import { expect, test } from "vitest";
import { isDisputed, LINKS, track } from "./disputes";
import { calendarLink } from "./reminder";

test.each([
  ["2026-12-26", "2026-12-26", "waiting", "30 days left"],
  ["2026-12-01", "2026-12-30", "waiting", "1 day left"],
  ["2026-12-01", "2026-12-31", "waiting", "Last day today"],
  ["2026-12-01", "2027-01-01", "late", "1 day past the limit"],
])("raised on %s, seen on %s: %s", (raisedOn, today, state, label) => {
  expect(track({ raisedOn }, today)).toMatchObject({ state, label });
});

test("a late dispute shows the Ombudsman's time limit, and a result ends the count", () => {
  expect(track({ raisedOn: "2026-12-01" }, "2027-01-05")).toMatchObject({ deadline: "2026-12-31", ombudsmanBy: "2027-03-31" });
  expect(track({ raisedOn: "2026-12-01", result: "corrected" }, "2027-01-05").state).toBe("corrected");
});

test("a disputed account is trusted again only in a report from after the correction", () => {
  const dispute = { account: "Loan (1)", raisedOn: "2026-12-01" };
  const corrected = { ...dispute, result: "corrected" as const, progressAt: "2026-12-20T10:00:00.000Z" };
  expect(isDisputed("Loan (1)", "2027-02-10", [dispute])).toBe(true);
  expect(isDisputed("Loan (1)", "2026-12-15", [corrected])).toBe(true);
  expect(isDisputed("Loan (1)", "2026-12-21", [corrected])).toBe(false);
  expect(isDisputed("Loan (1)", "2027-02-10", [{ ...corrected, result: "not changed" }])).toBe(true);
  expect(isDisputed("Card (2)", "2026-12-15", [dispute])).toBe(false);
});

test("official links go to official places", () => {
  for (const url of Object.values(LINKS)) expect(url).toMatch(/^(tel:1930$|https:\/\/(www\.cibil\.com|cms\.rbi\.org\.in|cybercrime\.gov\.in|www\.youtube\.com)(\/|$))/);
});

test("the day-30 reminder happens once, and payment reminders repeat", () => {
  expect(calendarLink("A", "B", "2027-01-25", true)).toContain("dates=20270125T100000");
  expect(calendarLink("A", "B", "2027-01-25", true)).not.toContain("recur");
  expect(calendarLink("A", "B", "2027-01-25")).toContain("recur=RRULE");
});
