import { expect, test } from "vitest";
import { addMonths, calendarLink, dateIn, daysUntil, nextOn, planReminder, weeksOf } from "./reminder";

test.each([
  [10, "2026-12-01", "2026-12-07", "2026-12-10", false],
  [10, "2026-12-07", "2026-12-07", "2026-12-10", false],
  [10, "2026-12-08", "2027-01-07", "2026-12-10", true],
  [10, "2026-12-26", "2027-01-07", "2027-01-10", false],
  [1, "2026-12-20", "2026-12-26", "2027-01-01", false],
  [3, "2026-12-29", "2027-01-28", "2027-01-03", true],
  [31, "2027-02-01", "2027-02-28", "2027-02-28", false],
  [31, "2026-12-29", "2027-01-28", "2026-12-31", true],
])("due on day %i, seen on %s", (day, today, first, nextDate, missesNext) => {
  expect(planReminder(day, today)).toEqual({ first, nextDate, missesNext });
});

test("a reminder is never on a day that some months lack, and never after the due date", () => {
  for (let day = 1; day <= 31; day++) {
    const { first, nextDate } = planReminder(day, "2027-02-01");
    expect(Number(first.slice(8))).toBeLessThanOrEqual(28);
    if (day > 3) expect(first <= nextDate).toBe(true);
  }
});

test("the calendar link carries the whole reminder", () => {
  const url = new URL(calendarLink("Pay SBI & ICICI", "Due on day 10", "2027-01-07"));
  expect(url.origin).toBe("https://calendar.google.com");
  expect(Object.fromEntries(url.searchParams)).toEqual({
    action: "TEMPLATE",
    text: "Pay SBI & ICICI",
    details: "Due on day 10",
    dates: "20270107T100000/20270107T101500",
    ctz: "Asia/Kolkata",
    recur: "RRULE:FREQ=MONTHLY",
  });
});

test("a due day is marked in every month, on the last day if the month is short", () => {
  expect(dateIn("2027-01", 31)).toBe("2027-01-31");
  expect(dateIn("2027-02", 31)).toBe("2027-02-28");
  expect(dateIn("2028-02", 30)).toBe("2028-02-29");
  expect(dateIn("2027-02", 5)).toBe("2027-02-05");
});

test("months and days are counted across a new year", () => {
  expect(addMonths("2026-12", 1)).toBe("2027-01");
  expect(addMonths("2027-01", -1)).toBe("2026-12");
  expect(nextOn(5, "2026-12-26")).toBe("2027-01-05");
  expect(nextOn(26, "2026-12-26")).toBe("2026-12-26");
  expect(daysUntil("2027-01-05", "2026-12-26")).toBe(10);
});

test("a month is laid out in weeks from Sunday", () => {
  const december = weeksOf("2026-12"); // 1 December 2026 is a Tuesday
  expect(december[0]).toEqual([null, null, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05"]);
  expect(december.at(-1)!.slice(0, 6)).toEqual(["2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", null]);
  expect(weeksOf("2026-02")).toHaveLength(4);
  expect(weeksOf("2027-05").flat().filter(Boolean)).toHaveLength(31);
});
