import { LINKS } from "@/lib/disputes";

/** For anything outside our four guides, such as personal details, which we never receive. */
export const OtherDispute = () => (
  <p className="text-muted">
    Is something else wrong, such as your name, your address or an enquiry you don&apos;t recognise?{" "}
    <a href={LINKS.cibilGuide.url} target="_blank" rel="noreferrer" className="font-semibold text-brand underline underline-offset-2">Follow CIBIL&apos;s dispute guide</a>
  </p>
);
