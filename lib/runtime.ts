import "server-only";
import { agents } from "@/lib/agents";

export type RuntimeMode = "direct-http" | "openai-compatible" | "unconfigured";

export function getRuntimeMode(): RuntimeMode {
  if (process.env.AI_RUNTIME === "direct-http" && process.env.AI_RUNTIME_BASE_URL) return "direct-http";
  if (process.env.AI_BASE_URL && process.env.AI_API_KEY && process.env.AI_MODEL) return "openai-compatible";
  return "unconfigured";
}

function runtimeBaseUrl() {
  const value = process.env.AI_RUNTIME_BASE_URL;
  if (!value) throw new Error("AI_RUNTIME_BASE_URL is not configured.");
  const url = new URL(value);
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Runtime URL must use HTTP or HTTPS.");
  return url.toString().replace(/\/$/, "");
}

async function runtimeFetch(path: string, init?: RequestInit) {
  const token = process.env.AI_RUNTIME_TOKEN;
  const response = await fetch(runtimeBaseUrl() + path, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {})
    },
    cache: "no-store",
    signal: init?.signal ?? AbortSignal.timeout(12_000)
  });
  if (!response.ok) throw new Error(`Runtime returned HTTP ${response.status}.`);
  return response.json();
}

export async function getRuntimeHealth() {
  const mode = getRuntimeMode();
  if (mode === "unconfigured") return { status: "unconfigured" as const, mode, message: "No AI runtime configured." };
  if (mode === "openai-compatible") return { status: "configured" as const, mode, message: "AI provider credentials are configured." };
  try {
    const remote = await runtimeFetch("/health");
    return { status: "connected" as const, mode, remote };
  } catch {
    return { status: "unreachable" as const, mode, message: "The configured runtime could not be reached." };
  }
}

export async function getRuntimeRegistry() {
  if (getRuntimeMode() !== "direct-http") {
    return { agents: agents.map(({ id, name, title, department, status, task }) => ({ id, name, title, department, status, task })) };
  }
  return runtimeFetch("/registry");
}

export async function getRuntimeState() {
  if (getRuntimeMode() !== "direct-http") {
    return {
      office: { id: "nexus-hq", name: "NEXUS AI Headquarters", floors: 1 },
      agents: agents.map(({ id, status, department, task }) => ({ id, status, department, task })),
      tasks: agents.filter((agent) => agent.status === "working").map((agent, index) => ({
        id: `assignment-${index + 1}`, title: agent.task, assigneeId: agent.id, status: "in_progress"
      }))
    };
  }
  return runtimeFetch("/state");
}

export async function sendRuntimeChat(input: {
  agentId: string;
  message: string;
  history: { role: "user" | "assistant"; content: string }[];
}) {
  const agent = agents.find((item) => item.id === input.agentId);
  if (!agent) throw new Error("That AI employee was not found.");
  const history = input.history.at(-1)?.role === "user" && input.history.at(-1)?.content === input.message
    ? input.history.slice(0, -1)
    : input.history;

  if (getRuntimeMode() === "direct-http") {
    const payload = await runtimeFetch("/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.AI_RUNTIME_MODEL || "default",
        messages: [
          { role: "system", content: agent.systemPrompt },
          ...history,
          { role: "user", content: input.message }
        ]
      }),
      signal: AbortSignal.timeout(45_000)
    });
    const reply = payload?.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) throw new Error("The runtime returned an empty response.");
    return reply.trim();
  }

  if (getRuntimeMode() === "openai-compatible") {
    const response = await fetch(process.env.AI_BASE_URL!.replace(/\/$/, "") + "/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.AI_API_KEY!}`
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL,
        messages: [
          { role: "system", content: agent.systemPrompt },
          ...input.history,
          { role: "user", content: input.message }
        ],
        temperature: 0.5
      }),
      signal: AbortSignal.timeout(45_000)
    });
    if (!response.ok) throw new Error(`AI provider returned HTTP ${response.status}.`);
    const payload = await response.json();
    const reply = payload?.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) throw new Error("The AI provider returned an empty response.");
    return reply.trim();
  }

  throw new Error("AI runtime is not configured. Set AI_RUNTIME and its connection details in .env.local.");
}