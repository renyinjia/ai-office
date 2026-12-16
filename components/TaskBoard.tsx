"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowRightLeft, Check, Circle, Clock3, Plus, RefreshCw } from "lucide-react";
import { agents } from "@/lib/agents";

type TaskStatus = "queued" | "in_progress" | "blocked" | "completed";
type OfficeTask = { id: string; title: string; description: string; assigneeId: string; status: TaskStatus; updatedAt: string; events: { id: string; message: string; at: string }[] };

export default function TaskBoard() {
  const [tasks, setTasks] = useState<OfficeTask[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assigneeId, setAssigneeId] = useState("ceo");
  const [handoffTo, setHandoffTo] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    const response = await fetch("/api/tasks", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load tasks.");
    setTasks(data.tasks);
  }, []);

  useEffect(() => { void refresh().catch((err) => setError(err.message)); }, [refresh]);

  async function create(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || busy) return;
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/tasks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, description, assigneeId }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create task.");
      setTitle(""); setDescription("");
      await refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not create task."); }
    finally { setBusy(false); }
  }

  async function update(input: { id: string; status?: TaskStatus; assigneeId?: string }) {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/tasks", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update task.");
      await refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not update task."); }
    finally { setBusy(false); }
  }

  const agentName = (id: string) => agents.find((agent) => agent.id === id)?.name ?? id;
  const activeCount = tasks.filter((task) => task.status === "in_progress").length;

  return (
    <section className="task-board">
      <div className="task-board-heading"><div><h3><Check size={16} /> Collaboration tasks</h3><p>Assign work, track progress, and hand tasks between specialists.</p></div><span className="task-count"><strong>{tasks.length}</strong> total · {activeCount} active</span></div>
      <form className="task-create" onSubmit={create}>
        <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} placeholder="What needs to get done?" aria-label="Task title" />
        <input value={description} onChange={(event) => setDescription(event.target.value)} maxLength={1000} placeholder="Optional context or expected outcome" aria-label="Task description" />
        <select value={assigneeId} onChange={(event) => setAssigneeId(event.target.value)} aria-label="Assign task to">{agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name} · {agent.title}</option>)}</select>
        <button type="submit" disabled={busy || title.trim().length < 2}><Plus size={15} /> Assign task</button>
      </form>
      {error && <p className="task-error">{error}</p>}
      {tasks.length === 0 ? <div className="task-empty"><Clock3 size={19} /><span>No tasks yet. Create an assignment to start coordinating your team.</span></div> : <div className="task-list">{tasks.map((task) => <article className="task-card" key={task.id}>
        <div className="task-card-main"><span className={"task-status-dot " + task.status}><Circle size={10} /></span><div className="task-card-copy"><strong>{task.title}</strong>{task.description && <p>{task.description}</p>}<small>{agentName(task.assigneeId)} · Updated {new Date(task.updatedAt).toLocaleString()}</small></div><span className={"task-status-label " + task.status}>{task.status.replace("_", " ")}</span></div>
        <div className="task-card-actions">
          {task.status !== "in_progress" && task.status !== "completed" && <button disabled={busy} onClick={() => void update({ id: task.id, status: "in_progress" })}><Clock3 size={13} /> Start</button>}
          {task.status !== "completed" && <button disabled={busy} onClick={() => void update({ id: task.id, status: "completed" })}><Check size={13} /> Complete</button>}
          <select aria-label={"Hand off " + task.title} value={handoffTo[task.id] ?? ""} onChange={(event) => setHandoffTo((state) => ({ ...state, [task.id]: event.target.value }))}><option value="">Choose specialist…</option>{agents.filter((agent) => agent.id !== task.assigneeId).map((agent) => <option key={agent.id} value={agent.id}>{agent.name} · {agent.title}</option>)}</select>
          <button disabled={busy || !handoffTo[task.id]} onClick={() => { const next = handoffTo[task.id]; void update({ id: task.id, assigneeId: next }); setHandoffTo((state) => ({ ...state, [task.id]: "" })); }}><ArrowRightLeft size={13} /> Hand off</button>
        </div>
        {task.events[0] && <div className="task-event"><RefreshCw size={11} /> {task.events[0].message}</div>}
      </article>)}</div>}
      <p className="task-disclaimer">Task records currently live in server memory and reset when the server restarts. Handoffs update ownership and the audit trail; they do not yet trigger autonomous agent execution or external actions.</p>
    </section>
  );
}
