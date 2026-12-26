const TERMS = [
  ["What we fetch", "The score, accounts, payment history and enquiries."],
  ["What we use it for", "Explaining your report and suggesting what to fix."],
  ["What we leave out", "Your address, email and date of birth never reach this browser. We only get the last four characters of your PAN and phone number."],
  ["Where it is kept", "In this browser. If you ask the chat a question, Google's AI sees your report's numbers, but not your name or account numbers."],
];

/** What the user agrees to before we fetch a report. Chat and Home show the same words. */
export const ConsentTerms = ({ className }: { className: string }) => (
  <dl className={`grid gap-x-8 gap-y-3 ${className}`}>
    {TERMS.map(([title, detail]) => (
      <div key={title}>
        <dt className="text-sm font-semibold">{title}</dt>
        <dd className="text-muted">{detail}</dd>
      </div>
    ))}
  </dl>
);
