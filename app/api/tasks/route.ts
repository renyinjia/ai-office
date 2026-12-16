import { NextResponse } from "next/server";
import { z } from "zod";
import { createTask, listTasks, updateTask } from "@/lib/tasks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).default(""),
  assigneeId: z.string().min(1)
});
const updateSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["queued", "in_progress", "blocked", "completed"]).optional(),
  assigneeId: z.string().min(1).optional()
}).refine((value) => value.status !== undefined || value.assigneeId !== undefined);

export async function GET() {
  return NextResponse.json({ tasks: listTasks() });
}

export async function POST(request: Request) {
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a task title and choose an assignee." }, { status: 400 });
  try {
    return NextResponse.json({ task: createTask(parsed.data) }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not create task." }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Send a valid task update." }, { status: 400 });
  try {
    const task = updateTask(parsed.data);
    if (!task) return NextResponse.json({ error: "Task not found." }, { status: 404 });
    return NextResponse.json({ task });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not update task." }, { status: 400 });
  }
}
