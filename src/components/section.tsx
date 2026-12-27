export const EDGE = "px-5 md:px-12 lg:px-20 xl:px-28";
export const LINK = "font-semibold text-brand underline underline-offset-4";

/** `band` gives the section a full-width tint, so the page has some rhythm without boxes. */
export function Section({ title, band, children }: { title: string; band?: boolean; children: React.ReactNode }) {
  return (
    <section className={`${EDGE} py-8 ${band ? "bg-canvas" : ""}`}>
      <h2 className="heading">{title}</h2>
      <div className="mt-4 space-y-5">{children}</div>
    </section>
  );
}

export const PageTitle = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <header className={`${EDGE} pt-8 md:pt-10`}>
    <h1 className="page-title">{title}</h1>
    <p className="mt-2 text-lg text-pretty text-muted">{children}</p>
  </header>
);

export const OfficialLinks = ({ links }: { links: { name: string; url: string; use: string }[] }) => (
  <ul className="list-disc space-y-3 pl-5">
    {links.map(({ name, url, use }) => (
      <li key={url}>
        <a href={url} target={url.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className={LINK}>{name}</a>
        <span className="block text-muted">{use}</span>
      </li>
    ))}
  </ul>
);
