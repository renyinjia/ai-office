import "server-only";
import { randomUUID } from "node:crypto";
import { agents } from "@/lib/agents";

export type TaskStatus = "queued" | "in_progress" | "blocked" | "completed";
export type TaskEvent = { id: string; type: "created" | "started" | "completed" | "handed_off" | "blocked"; message: string; at: string };
export type OfficeTask = {
  id: string;
  title: string;
  description: string;
  assigneeId: string;
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
  events: TaskEvent[];
};

type TaskStore = { tasks: OfficeTask[] };
const globalStore = globalThis as typeof globalThis & { __nexusTaskStore?: TaskStore };
const store = globalStore.__nexusTaskStore ?? (globalStore.__nexusTaskStore = { tasks: [] });

function validAgent(id: string) {
  return agents.some((agent) => agent.id === id);
}

export function listTasks() {
  return [...store.tasks].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function createTask(input: { title: string; description: string; assigneeId: string }) {
  if (!validAgent(input.assigneeId)) throw new Error("Choose a valid AI employee.");
  const now = new Date().toISOString();
  const task: OfficeTask = {
    id: randomUUID(),
    title: input.title.trim(),
    description: input.description.trim(),
    assigneeId: input.assigneeId,
    status: "queued",
    createdAt: now,
    updatedAt: now,
    events: [{ id: randomUUID(), type: "created", message: `Task assigned to ${agents.find((agent) => agent.id === input.assigneeId)!.name}.`, at: now }]
  };
  store.tasks.unshift(task);
  return task;
}

export function updateTask(input: { id: string; status?: TaskStatus; assigneeId?: string }) {
  const task = store.tasks.find((item) => item.id === input.id);
  if (!task) return null;
  if (input.assigneeId && !validAgent(input.assigneeId)) throw new Error("Choose a valid AI employee.");
  const previousAssignee = task.assigneeId;
  if (input.assigneeId) task.assigneeId = input.assigneeId;
  if (input.status) task.status = input.status;
  const now = new Date().toISOString();
  task.updatedAt = now;
  let type: TaskEvent["type"] = "started";
  let message = "Task moved to in progress.";
  if (input.assigneeId && input.assigneeId !== previousAssignee) {
    type = "handed_off";
    const from = agents.find((agent) => agent.id === previousAssignee)?.name ?? previousAssignee;
    const to = agents.find((agent) => agent.id === input.assigneeId)?.name ?? input.assigneeId;
    message = `Handed off from ${from} to ${to}.`;
    if (!input.status) task.status = "queued";
  } else if (input.status === "completed") {
    type = "completed";
    message = "Task marked complete.";
  } else if (input.status === "blocked") {
    type = "blocked";
    message = "Task marked as blocked.";
  } else if (input.status === "queued") {
    type = "created";
    message = "Task returned to the queue.";
  }
  task.events.unshift({ id: randomUUID(), type, message, at: now });
  return task;
}
