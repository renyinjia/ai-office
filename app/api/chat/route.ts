import { NextResponse } from "next/server";
import { z } from "zod";
import { agents } from "@/lib/agents";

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

  const agent = agents.find((item) => item.id === parsed.data.agentId);
  if (!agent) return NextResponse.json({ error: "That AI employee was not found." }, { status: 404 });

  const apiKey = process.env.AI_API_KEY;
  const baseUrl = process.env.AI_BASE_URL;
  const model = process.env.AI_MODEL;
  if (!apiKey || !baseUrl || !model) {
    return NextResponse.json({
      error: "AI runtime is not configured yet. Add AI_BASE_URL, AI_API_KEY and AI_MODEL to your server .env.local file."
    }, { status: 503 });
  }

  try {
    const endpoint = baseUrl.replace(/\/$/, "") + "/chat/completions";
    const upstream = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: agent.systemPrompt },
          ...(parsed.data.history ?? []).map((item) => ({ role: item.role, content: item.content }))
        ],
        temperature: 0.5
      }),
      signal: AbortSignal.timeout(45_000)
    });
    if (!upstream.ok) {
      const detail = await upstream.text().catch(() => "");
      console.error("AI runtime request failed:", upstream.status, detail.slice(0, 500));
      return NextResponse.json({ error: "The AI provider returned an error. Check your runtime settings and try again." }, { status: 502 });
    }
    const payload = await upstream.json();
    const reply = payload?.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) {
      return NextResponse.json({ error: "The AI provider returned an empty response." }, { status: 502 });
    }
    return NextResponse.json({ reply: reply.trim(), agent: agent.id });
  } catch (error) {
    console.error("AI runtime connection error:", error);
    return NextResponse.json({ error: "Could not reach the AI runtime. Check the server URL and network connection." }, { status: 502 });
  }
}