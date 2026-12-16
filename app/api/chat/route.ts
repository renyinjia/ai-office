import { NextResponse } from "next/server";
import { z } from "zod";
import { agents } from "@/lib/agents";
import { sendRuntimeChat } from "@/lib/runtime";

export const runtime = "nodejs";

const requestSchema = z.object({
  agentId: z.string().min(1),
  message: z.string().trim().min(1).max(6000),
  history: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().max(6000)
  })).max(12).optional()
});

export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please send a valid message." }, { status: 400 });
  if (!agents.some((agent) => agent.id === parsed.data.agentId)) {
    return NextResponse.json({ error: "That AI employee was not found." }, { status: 404 });
  }

  try {
    const reply = await sendRuntimeChat({
      agentId: parsed.data.agentId,
      message: parsed.data.message,
      history: parsed.data.history ?? []
    });
    return NextResponse.json({ reply, agent: parsed.data.agentId });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The AI runtime request failed.";
    const status = message.includes("not configured") ? 503 : 502;
    console.error("NEXUS runtime chat error:", message);
    return NextResponse.json({ error: status === 503 ? message : "The AI runtime could not complete this request. Check its connection and logs." }, { status });
  }
}