import { NextResponse } from "next/server";
import { getRuntimeHealth } from "@/lib/runtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const health = await getRuntimeHealth();
  return NextResponse.json({
    service: "nexus-office",
    ...health,
    timestamp: new Date().toISOString()
  });
}