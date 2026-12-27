/** Days before the due date. For due dates early in the month it is a little longer. */
const DAYS_BEFORE = 3;

/** "en-CA" writes dates as YYYY-MM-DD. */
export const todayInIndia = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

const iso = (date: Date) => date.toISOString().slice(0, 10);

/** "2026-12" and 1 → "2027-01" */
export function addMonths(month: string, count: number): string {
  const [year, number] = month.split("-").map(Number);
  return iso(new Date(Date.UTC(year, number - 1 + count, 1))).slice(0, 7);
}

export function daysInMonth(month: string): number {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number, 0)).getUTCDate();
}

/** Uses the month's last day if the month is too short. */
export const dateIn = (month: string, day: number) => `${month}-${String(Math.min(day, daysInMonth(month))).padStart(2, "0")}`;

/** The first date on or after today that falls on this day. */
export function nextOn(day: number, today: string): string {
  const month = today.slice(0, 7);
  const thisMonth = dateIn(month, day);
  return thisMonth >= today ? thisMonth : dateIn(addMonths(month, 1), day);
}

export const addDays = (date: string, days: number) => iso(new Date(Date.parse(date) + days * 86_400_000));

export const daysUntil = (date: string, today: string) => (Date.parse(date) - Date.parse(today)) / 86_400_000;

/** Weeks from Sunday to Saturday. Days outside the month are null. */
export function weeksOf(month: string): (string | null)[][] {
  const blanks = new Date(`${month}-01T00:00:00Z`).getUTCDay();
  const cells = [...Array<null>(blanks).fill(null), ...Array.from({ length: daysInMonth(month) }, (_, index) => dateIn(month, index + 1))];
  return Array.from({ length: Math.ceil(cells.length / 7) }, (_, week) => Array.from({ length: 7 }, (_, day) => cells[week * 7 + day] ?? null));
}

/** The reminder always lands on day 1 to 28, because monthly events skip months that lack the day. */
export function planReminder(day: number, today: string) {
  const first = nextOn(day > DAYS_BEFORE ? day - DAYS_BEFORE : 25 + day, today);
  const nextDate = nextOn(day, today);
  return { first, nextDate, missesNext: nextDate < first };
}

/** Opens a filled-in event, which repeats monthly unless it happens `once`. The user saves it, so we need no access to their calendar: R21. */
export function calendarLink(title: string, details: string, first: string, once = false): string {
  const date = first.replaceAll("-", "");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    details,
    dates: `${date}T100000/${date}T101500`,
    ctz: "Asia/Kolkata",
    ...(!once && { recur: "RRULE:FREQ=MONTHLY" }),
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}
