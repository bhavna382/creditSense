import { Bricolage_Grotesque } from "next/font/google";

/** A bolder font for the titles of the reading pages: credit basics, loan types and disputes. */
export const display = Bricolage_Grotesque({ subsets: ["latin"] });
export const GUIDE_HEADING = `${display.className} text-2xl font-bold tracking-tight md:text-3xl`;
export const GUIDE_SUBHEADING = "text-xl font-semibold";

export const GuideHeader = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <header>
    <h1 className={`${display.className} text-4xl font-bold tracking-tight text-balance md:text-5xl`}>{title}</h1>
    <p className="mt-3 max-w-3xl text-lg text-pretty text-muted">{children}</p>
  </header>
);
