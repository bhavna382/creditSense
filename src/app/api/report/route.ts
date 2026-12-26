import { z } from "zod";
import { DEMO_USERS } from "@/lib/demo-users";
import { fetchReport } from "@/server/bureau/client";

const input = z.object({
  userId: z.enum(DEMO_USERS.map((user) => user.id)),
  consent: z.literal(true),
  after: z.iso.date().optional(),
});

export async function POST(request: Request) {
  const { data, success } = input.safeParse(await request.json().catch(() => null));
  if (!success) return Response.json({ error: "Please choose a demo user and give consent first." }, { status: 400 });
  try {
    return Response.json(await fetchReport(data.userId, data.after));
  } catch (error) {
    console.error("Bureau report failed", error);
    return Response.json({ error: "We couldn't read this report properly, so we stopped instead of guessing. Please try again." }, { status: 502 });
  }
}
