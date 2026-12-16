import { NextResponse } from "next/server";
import { agents } from "@/lib/agents";

export async function GET() {
  return NextResponse.json({
    office: { id: "nexus-hq", name: "NEXUS AI Headquarters", floors: 1 },
    agents: agents.map(({ id, status, department, task }) => ({ id, status, department, task })),
    tasks: agents.filter((agent) => agent.status === "working").map((agent, index) => ({
      id: `assignment-${index + 1}`,
      title: agent.task,
      assigneeId: agent.id,
      status: "in_progress"
    }))
  });
}