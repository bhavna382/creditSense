import { createChat, type Path } from "./store";

export const START_OPTIONS: { path: Path; title: string; detail: string; cta: string; reply: string }[] = [
  {
    path: "report",
    title: "Fetch my report",
    detail: "See what is helping your CIBIL score, what is hurting it, and what to fix first.",
    cta: "Start with my report",
    reply: "Let's look at your CIBIL report. I need your permission before I fetch it.",
  },
  {
    path: "new",
    title: "I'm new to credit",
    detail: "Never had a loan or credit card? Learn how scores work and how to start safely.",
    cta: "Show me the basics",
    reply: "Welcome! Here is how credit scores work, and a safe way to start.",
  },
];

/** Returns the link to the new chat. */
export function startChat(path: Path): string {
  const { title, reply } = START_OPTIONS.find((option) => option.path === path)!;
  return `/chat/${createChat(path, title, [{ role: "user", text: title }, { role: "assistant", text: reply }])}`;
}
