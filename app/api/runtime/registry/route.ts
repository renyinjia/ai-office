import { NextResponse } from "next/server";
import { getRuntimeRegistry } from "@/lib/runtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getRuntimeRegistry());
  } catch {
    return NextResponse.json({ error: "Could not load the runtime agent registry." }, { status: 502 });
  }
}