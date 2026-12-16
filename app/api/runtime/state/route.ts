import { NextResponse } from "next/server";
import { getRuntimeState } from "@/lib/runtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getRuntimeState());
  } catch {
    return NextResponse.json({ error: "Could not load the runtime office state." }, { status: 502 });
  }
}