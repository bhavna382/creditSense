import type { z } from "zod";

const MODEL = "gemini-3.5-flash-lite";
/** Used when the first is down or over its limit. */
const BACKUP_MODEL = "gemini-3.1-flash-lite";
const TIMEOUT_MS = 20_000;

/** The message is safe to show to the user. */
export class AiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

type Request<T> = {
  instructions: string;
  messages: { role: "user" | "assistant"; text: string }[];
  /** What Gemini must return, as JSON Schema. */
  format: object;
  /** Checks the same shape on our side, because a model can still get it wrong. */
  shape: z.ZodType<T>;
  /** Returns what is wrong with the answer, or undefined if it is fine. */
  findProblem: (answer: T) => string | undefined;
};

async function callModel<T>(model: string, key: string, { instructions, messages, format, shape, findProblem }: Request<T>): Promise<T> {
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: instructions }] },
      contents: messages.map(({ role, text }) => ({ role: role === "assistant" ? "model" : "user", parts: [{ text }] })),
      generationConfig: { responseMimeType: "application/json", responseJsonSchema: format, thinkingConfig: { thinkingLevel: "low" } },
    }),
  });
  const body = await response.json();
  if (!response.ok) throw new AiError(body.error?.message ?? "Gemini refused the request", response.status);
  const parts: { text?: string; thought?: boolean }[] = body.candidates?.[0]?.content?.parts ?? [];
  const answer = shape.parse(JSON.parse(parts.filter(({ thought }) => !thought).map(({ text }) => text ?? "").join("")));
  const problem = findProblem(answer);
  if (problem) throw new Error(problem);
  return answer;
}

/** Tries twice. If both fail, the user is told, and never gets a made-up answer. */
export async function askGemini<T>(request: Request<T>): Promise<T> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) console.error("GEMINI_API_KEY is missing from .env.local");
  let model = MODEL;
  let limited = false;
  for (let tries = 0; key && tries < 2; tries++) {
    try {
      return await callModel(model, key, request);
    } catch (error) {
      limited = error instanceof AiError && error.status === 429;
      console.error(`${model} failed:`, error instanceof Error ? error.message : error);
      // An answer that only failed our checks is worth asking the same model for again.
      if (error instanceof AiError || error instanceof DOMException || error instanceof TypeError) model = BACKUP_MODEL;
    }
  }
  throw limited ? new AiError("The AI has reached its limit for now. Please try again in a little while.", 429) : new AiError("The AI isn't available right now. Please try again.", 503);
}

export function errorResponse(error: unknown) {
  if (error instanceof AiError) return Response.json({ error: error.message }, { status: error.status });
  throw error;
}
