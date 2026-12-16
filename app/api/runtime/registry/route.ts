import { NextResponse } from "next/server";
import { agents } from "@/lib/agents";

export async function GET() {
  return NextResponse.json({
    agents: agents.map(({ id, name, title, department, status, task }) => ({
      id, name, title, department, status, task
    }))
  });
}