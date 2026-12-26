import { availableButtons, cleanButtons, hideIdentity, layOutAnswer, type RawButton } from "./assistant";
import { briefing } from "./briefing";
import { todayInIndia } from "./reminder";
import { addMessage, getState, latestReport, sessionOf, type Dispute } from "./store";

/** Enough for follow-up questions without sending a whole long chat. */
const RECENT_MESSAGES = 12;
const OFFLINE = "We couldn't reach the AI. Check your internet connection and try again.";

async function post<T>(url: string, body: object): Promise<T> {
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => {
    throw new Error(OFFLINE);
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error ?? "The AI isn't available right now. Please try again.");
  return result;
}

async function answerChat(chatId: string) {
  const session = sessionOf(getState());
  const chat = session?.chats.find(({ id }) => id === chatId);
  if (!session || !chat) return;
  const report = latestReport(session.reports);
  const names = [session.user.name, report?.data.name ?? ""];
  const buttons = availableButtons(session);
  const messages = chat.messages.slice(-RECENT_MESSAGES).map(({ role, text }) => ({ role, text: hideIdentity(text, names) }));
  const result = await post<{ answer: string; buttons: RawButton[] }>("/api/chat", { briefing: briefing(session, todayInIndia()), buttons, messages });
  addMessage(chatId, { role: "assistant", text: layOutAnswer(result.answer), buttons: cleanButtons(result.buttons, buttons, report) });
}

const waiting = new Map<string, Promise<void>>();

/** Answers the last question in a chat. Asking again while it waits returns the same request, so nothing is sent twice. */
export function ask(chatId: string): Promise<void> {
  const request = waiting.get(chatId) ?? answerChat(chatId).finally(() => waiting.delete(chatId));
  waiting.set(chatId, request);
  return request;
}

/** Returns an email with blanks, which `fillEmail` completes. */
export const writeEmail = async ({ issue, correction, name }: Dispute) =>
  (await post<{ email: string }>("/api/email", { issue, correction: hideIdentity(correction, [name]) })).email;
