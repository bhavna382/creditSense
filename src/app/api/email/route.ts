import { z } from "zod";
import { ISSUES } from "@/lib/actions";
import { findEmailProblem, layOutEmail } from "@/lib/disputes";
import { askGemini, errorResponse } from "@/server/ai/gemini";
import { EMAIL_INSTRUCTIONS } from "@/server/ai/guide";

/** No account, name, amount or date from the report is sent. Our code fills those in later. */
const input = z.object({
  issue: z.enum(Object.keys(ISSUES) as [keyof typeof ISSUES]),
  correction: z.string().trim().min(1).max(1000),
});

export async function POST(request: Request) {
  const { data, success } = input.safeParse(await request.json().catch(() => null));
  if (!success) return Response.json({ error: "Please write what is correct first, in up to 1,000 characters." }, { status: 400 });
  const { issue, correction } = data;
  const text = `The problem: ${ISSUES[issue].title}. ${ISSUES[issue].detail}\nWhat the person wrote about what is correct:\n${correction}`;
  try {
    const { paragraphs } = await askGemini({
        instructions: EMAIL_INSTRUCTIONS,
        messages: [{ role: "user", text }],
        format: { type: "object", properties: { paragraphs: { type: "array", items: { type: "string" } } }, required: ["paragraphs"] },
        shape: z.object({ paragraphs: z.array(z.string().trim().min(1).max(1500)).min(4).max(14) }),
        findProblem: (email) => findEmailProblem(layOutEmail(email.paragraphs), correction),
    });
    return Response.json({ email: layOutEmail(paragraphs) });
  } catch (error) {
    return errorResponse(error);
  }
}
