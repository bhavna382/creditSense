export const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** "2026-11" → "Nov 2026" */
export const formatMonth = (month: string) => formatDate(`${month}-01`).replace(/^\d+ /, "");

export const formatRupees = (amount: number) => `₹${Math.round(amount).toLocaleString("en-IN")}`;

export const formatPercent = (percent: number) => `${Number(percent.toFixed(1))}%`;

export const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

export const joinWords = (words: string[]) =>
  words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;

const ACRONYMS = new Set(["HDFC", "ICICI", "SBI", "IDFC", "IDBI", "RBL", "HSBC"]);

/** "HDFC BANK LTD" → "HDFC Bank" */
export const formatLender = (name: string) =>
  name
    .replace(/ LTD$/, "")
    .replace(/[A-Z]+/g, (word) => (ACRONYMS.has(word) ? word : word === "AND" ? "and" : word[0] + word.slice(1).toLowerCase()));
