import { z } from "zod";
import { BUTTON_IDS, unknownNumbers } from "@/lib/assistant";
import { ISSUES } from "@/lib/actions";
import { askGemini, errorResponse } from "@/server/ai/gemini";
import { chatInstructions } from "@/server/ai/guide";

/** The browser removes personal details before sending this. See `lib/ask.ts`. */
const input = z.object({
  briefing: z.string().max(20_000),
  buttons: z.array(z.enum(BUTTON_IDS)).min(1),
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().min(1).max(4000) })).min(1).max(20),
});

const answer = z.object({
  answer: z.string().trim().min(1).max(4000),
  buttons: z.array(
    z.object({ id: z.string(), accountId: z.string().optional(), issue: z.string().optional(), amount: z.number().optional(), rate: z.number().optional(), months: z.number().optional() }),
  ),
});

export async function POST(request: Request) {
  const { data, success } = input.safeParse(await request.json().catch(() => null));
  if (!success) return Response.json({ error: "We couldn't read that question. Please clear the chat and ask again." }, { status: 400 });

  const instructions = chatInstructions(data.briefing, data.buttons);
  const given = [instructions, ...data.messages.map(({ text }) => text)].join("\n");
  try {
    return Response.json(
      await askGemini({
        instructions,
        messages: data.messages,
        format: {
          type: "object",
          properties: {
            answer: { type: "string" },
            buttons: {
              type: "array",
              maxItems: 3,
              items: {
                type: "object",
                properties: {
                  id: { type: "string", enum: data.buttons },
                  accountId: { type: "string", description: "Only for dispute" },
                  issue: { type: "string", enum: Object.keys(ISSUES), description: `Only for dispute. ${Object.entries(ISSUES).map(([id, { title }]) => `${id}: ${title}`).join(". ")}` },
                  amount: { type: "number", description: "Only for emi, in rupees" },
                  rate: { type: "number", description: "Only for emi, percent a year" },
                  months: { type: "number", description: "Only for emi" },
                },
                required: ["id"],
              },
            },
          },
          required: ["answer", "buttons"],
        },
        shape: answer,
        findProblem: (result) => {
          const unknown = unknownNumbers(result.answer, given);
          return unknown.length ? `The answer has numbers we didn't give: ${unknown.join(", ")}` : undefined;
        },
      }),
    );
  } catch (error) {
    return errorResponse(error);
  }
}
