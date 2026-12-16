import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  const configured = Boolean(process.env.AI_BASE_URL && process.env.AI_API_KEY && process.env.AI_MODEL);
  return NextResponse.json({
    status: "ok",
    service: "nexus-office",
    adapter: "openai-compatible",
    modelConfigured: configured,
    timestamp: new Date().toISOString()
  });
}