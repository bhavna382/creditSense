import { expect, test, vi } from "vitest";
import { POST } from "@/app/api/report/route";
import { fetchReport } from "./client";
import { mask, toCreditReport, toDate, toHistory, toScore } from "./mapper";
import ananya from "./mock/ananya.json";

const total = (values: (number | null)[]) => values.reduce<number>((sum, value) => sum + (value ?? 0), 0);

test("Rahul's report matches the sample CIBIL report", async () => {
  const report = await fetchReport("rahul");
  const cards = report.accounts.filter((account) => account.isCard);
  expect(report).toMatchObject({ score: 782, date: "2026-12-25", controlNumber: "4829105642" });
  expect(report.accounts.map((account) => account.status)).toEqual(["Active", "Active", "Active", "Closed"]);
  expect(total(report.accounts.map((account) => account.highCredit))).toBe(5409200);
  expect(total(report.accounts.map((account) => account.balance))).toBe(3586450);
  expect(total(cards.map((card) => card.balance)) / total(cards.map((card) => card.creditLimit))).toBeCloseTo(0.184, 3);
  expect(report.accounts[0]).toMatchObject({ type: "Housing Loan", ownership: "Joint", creditLimit: null, writtenOff: null });
  expect(report.enquiries).toHaveLength(3);
});

test("months the lender didn't report stay marked as missing", async () => {
  const { history } = (await fetchReport("rahul")).accounts[2];
  expect(history).toHaveLength(36);
  expect(history.find((item) => item.month === "2024-02")?.code).toBe("030");
  expect(history.filter((item) => item.code === "XXX")).toHaveLength(12);
});

test("Ananya's report has the problems we want to show", async () => {
  const { score, accounts, enquiries } = await fetchReport("ananya");
  expect(score).toBe(642);
  expect(accounts[0]).toMatchObject({ overdue: 8450, history: expect.arrayContaining([{ month: "2026-11", code: "030" }]) });
  expect(accounts[1].balance / accounts[1].creditLimit!).toBe(0.78);
  expect(enquiries).toHaveLength(5);
});

test("asking for a report after the last one returns the newer one", async () => {
  expect((await fetchReport("ananya", "2026-12-25")).score).toBe(668);
  expect((await fetchReport("ananya", "2027-02-10")).score).toBe(668);
});

test("a user without enough history has no score, not a low one", async () => {
  expect(await fetchReport("kabir")).toMatchObject({ score: null, accounts: [], enquiries: [] });
});

test("values are converted correctly", () => {
  expect(toScore("00786")).toBe(786);
  expect(toDate("28112024")).toBe("2024-11-28");
  expect(toHistory("STD029000", "01012026", "01112025")).toEqual([
    { month: "2026-01", code: "STD" },
    { month: "2025-12", code: "029" },
    { month: "2025-11", code: "000" },
  ]);
});

test("wrong values are rejected", () => {
  expect(() => toScore("950")).toThrow();
  expect(() => toScore("abc")).toThrow();
  expect(() => toDate("31022026")).toThrow();
  expect(() => toHistory("000000", "01012026", "01112025")).toThrow();
});

type Response = typeof ananya;
const broken: [string, (response: Response) => void][] = [
  ["a missing account", (r) => r.consumerCreditData[0].accounts.pop()],
  ["a wrong balance", (r) => (r.consumerCreditData[0].accounts[0].currentBalance += 1)],
  ["a missing enquiry", (r) => r.consumerCreditData[0].enquiries.pop()],
  ["a missing score", (r) => (r.consumerCreditData[0].scores = [])],
  ["a renamed field", (r) => delete (r.consumerCreditData[0].accounts[0] as Partial<Response["consumerCreditData"][0]["accounts"][0]>).amountOverdue],
];
test.each(broken)("a report with %s is rejected", (_, breakIt) => {
  const response = structuredClone(ananya);
  breakIt(response);
  expect(() => toCreditReport(response)).toThrow();
});

test("an unknown loan code still shows the account", () => {
  const response = structuredClone(ananya);
  response.consumerCreditData[0].accounts[0].accountType = "99";
  expect(toCreditReport(response).accounts[0].type).toBe("Other loan");
});

const post = (body: unknown) => POST(new Request("http://localhost/api/report", { method: "POST", body: JSON.stringify(body) }));

test("the API never returns personal details", async () => {
  const response = await post({ userId: "ananya", consent: true });
  const body = await response.text();
  const { ids, telephones, emails, addresses, names } = ananya.consumerCreditData[0];
  expect(response.status).toBe(200);
  const personal = [ids[0].idNumber, telephones[0].telephoneNumber, emails[0].emailID, addresses[0].line1, names[0].birthDate, "5241XXXXXXXX6604"];
  for (const detail of personal) expect(body).not.toContain(detail);
});

test.each([[{ userId: "ananya" }], [{ userId: "ananya", consent: false }], [{ userId: "nobody", consent: true }], [null]])(
  "the API refuses %j",
  async (body) => expect((await post(body)).status).toBe(400),
);

test("the API gives a clear message when a report can't be read", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { scores } = ananya.consumerCreditData[0];
  const original = scores[0].score;
  scores[0].score = "00000";
  const response = await post({ userId: "ananya", consent: true });
  scores[0].score = original;
  expect(response.status).toBe(502);
  expect((await response.json()).error).toContain("stopped instead of guessing");
});

test("the profile shows only the last four characters", async () => {
  expect((await fetchReport("ananya")).profile).toEqual({ phone: "••••••0020", pan: "••••••678K" });
  expect([mask("1234"), mask(""), mask()]).toEqual([null, null, null]);
});
