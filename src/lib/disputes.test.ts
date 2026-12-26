import { expect, test } from "vitest";
import { fetchReport } from "@/server/bureau/client";
import { ISSUES, type Issue } from "./actions";
import { describeDispute, emailSubject, fillEmail, findEmailProblem, GUIDES, layOutEmail, mailLink, track } from "./disputes";

const open = async (issue: Issue, lender = "BAJAJ") => {
  const report = await fetchReport("ananya");
  return describeDispute(report, { accountId: report.accounts.find((account) => account.lender.includes(lender))!.id, issue });
};
const valueOf = (facts: { label: string; value: string }[], label: string) => facts.find((fact) => fact.label === label)?.value;

test("each kind of dispute shows the facts it is about", async () => {
  expect(valueOf((await open("balance")).facts, "Overdue")).toBe("₹8,450");
  expect(valueOf((await open("status")).facts, "Months marked late")).toBe("Nov 2026 and Jun 2026");
  expect(valueOf((await open("status")).facts, "Written off")).toBeUndefined();
  expect(valueOf((await open("ownership")).facts, "Ownership")).toBe("Individual");
  expect((await open("unknown", "QUICKRUPEE")).facts.map(({ label }) => label)).toContain("Opened");
});

test("every kind has steps and official links, and only an unknown account has no email", () => {
  for (const issue of Object.keys(ISSUES) as Issue[]) {
    const { steps, help, ask, proof } = GUIDES[issue];
    expect(steps.length).toBeGreaterThan(2);
    expect(Boolean(ask)).toBe(issue !== "unknown");
    expect(proof.length > 0).toBe(issue !== "unknown");
    for (const { url } of help) expect(url).toMatch(/^(tel:1930$|https:\/\/(www\.cibil\.com|www\.rbi\.org\.in|cms\.rbi\.org\.in|cybercrime\.gov\.in))/);
  }
  expect(GUIDES.unknown.help[0].url).toContain("cybercrime.gov.in");
});

test.each([
  [undefined, "2026-12-26", "to raise", "Not raised yet"],
  ["2026-12-26", "2026-12-26", "waiting", "30 days left"],
  ["2026-12-01", "2026-12-30", "waiting", "1 day left"],
  ["2026-12-01", "2026-12-31", "waiting", "Last day today"],
  ["2026-12-01", "2027-01-01", "late", "1 day past the limit"],
])("raised on %s, seen on %s: %s", (raisedOn, today, state, label) => {
  expect(track({ issue: "balance", raisedOn }, today)).toMatchObject({ state, label });
});

test("a late dispute shows the Ombudsman's time limit, and a result ends the count", () => {
  expect(track({ issue: "balance", raisedOn: "2026-12-01" }, "2027-01-05")).toMatchObject({ deadline: "2026-12-31", ombudsmanBy: "2027-03-31" });
  expect(track({ issue: "balance", raisedOn: "2026-12-01", result: "corrected" }, "2027-01-05").state).toBe("corrected");
  expect(track({ issue: "unknown" }, "2027-01-05").label).toBe("Needs urgent attention");
});

const EMAIL = "To the officer,\n\nMy {{account}} is wrong in the report of {{report_date}}.\n\n{{report_facts}}\n\nI paid on 2 December.\n\n{{rbi_rule}}\n\nRegards,\n{{name}}";

test("our code, not the AI, puts the facts into the email", async () => {
  const facts = await open("balance");
  expect(emailSubject(facts)).toContain("Bajaj Finance personal loan ending 7745");
  const email = fillEmail(EMAIL, { ...facts, proof: [GUIDES.status.proof[0]] });
  expect(email).toContain("- Overdue: ₹8,450");
  expect(email).toContain("- the closure letter or no-dues certificate");
  expect(email).toContain("Regards,\nAnanya Iyer\n");
  expect(email).toMatch(/no-dues certificate\n\nRegards,/);
  expect(email).not.toContain("{{");
  expect(fillEmail(EMAIL, { ...facts, proof: [] })).not.toContain("attached");
});

test("an email is refused if a blank is missing, or it adds a number of its own", () => {
  const wrote = "I paid it on 2 December.";
  expect(findEmailProblem(EMAIL, wrote)).toBeUndefined();
  expect(findEmailProblem(EMAIL.replace("I paid", "I paid ₹8,450"), "paid 8450 on 2 dec")).toBeUndefined();
  expect(findEmailProblem(`${EMAIL}\nI have attached a receipt.`, wrote)).toContain("attachments");
  expect(findEmailProblem(EMAIL.replace("{{name}}", "Ananya"), wrote)).toContain("blanks");
  expect(findEmailProblem(EMAIL.replace("2 December", "2 December 2026"), wrote)).toContain("2026");
});

test("lists get their own paragraph even if the AI wrote them into a sentence", () => {
  expect(layOutEmail(["It shows: {{report_facts}}. This is wrong.", "{{rbi_rule}}", "Please reply.", "Regards,", "{{name}}"])).toBe("It shows:\n\n{{report_facts}}\n\nThis is wrong.\n\n{{rbi_rule}}\n\nPlease reply.\n\nRegards,\n{{name}}");
});

test("the mail link keeps symbols and line breaks, and never guesses an address", () => {
  const link = mailLink("A & B", "₹100?\nThanks");
  expect(link).toBe("mailto:?subject=A%20%26%20B&body=%E2%82%B9100%3F%0D%0AThanks");
});
