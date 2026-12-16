"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { Activity, ArrowUpRight, Bot, Building2, CheckCircle2, ChevronRight, CircleHelp, Command, Cpu, MessageSquare, Plus, Send, Sparkles, Users, Zap } from "lucide-react";
import { agents, departments, type Agent, type Department } from "@/lib/agents";
import TaskBoard from "@/components/TaskBoard";

const OfficeScene = dynamic(() => import("@/components/OfficeScene"), { ssr: false, loading: () => <div className="scene-loading">Preparing your 3D headquarters…</div> });

type ChatMessage = { role: "user" | "assistant"; content: string };

export default function Home() {
  const [selectedId, setSelectedId] = useState("ceo");
  const [activeDepartment, setActiveDepartment] = useState<Department | "All">("All");
  const [messages, setMessages] = useState<Record<string, ChatMessage[]>>({
    ceo: [{ role: "assistant", content: "Welcome to NEXUS. I'm Avery, your Chief of Staff. Tell me the outcome you want and I'll help shape the work." }]
  });
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [runtimeStatus, setRuntimeStatus] = useState("Checking…");
  const [runtimeMode, setRuntimeMode] = useState("unknown");

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const response = await fetch("/api/runtime/health", { cache: "no-store" });
        const data = await response.json();
        if (!active) return;
        setRuntimeMode(data.mode || "unknown");
        setRuntimeStatus(data.status === "connected" ? "Connected" : data.status === "configured" ? "Configured" : data.status === "unreachable" ? "Offline" : "Not configured");
      } catch {
        if (active) setRuntimeStatus("Unavailable");
      }
    };
    void refresh();
    const interval = window.setInterval(refresh, 30000);
    return () => { active = false; window.clearInterval(interval); };
  }, []);
  const selected = agents.find((agent) => agent.id === selectedId) ?? agents[0];
  const currentMessages = messages[selected.id] ?? [];
  const visibleAgents = useMemo(() => agents.filter((agent) => activeDepartment === "All" || agent.department === activeDepartment), [activeDepartment]);
  const activeCount = agents.filter((agent) => agent.status === "working").length;

  async function sendMessage() {
    const message = draft.trim();
    if (!message || sending) return;
    setDraft("");
    setError("");
    const next = [...currentMessages, { role: "user" as const, content: message }];
    setMessages((state) => ({ ...state, [selected.id]: next }));
    setSending(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentId: selected.id, message, history: next.slice(-10) })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The agent could not respond.");
      setMessages((state) => ({ ...state, [selected.id]: [...next, { role: "assistant", content: data.reply }] }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#"><span className="brand-mark"><Command size={19} /></span><span>NEXUS <small>AI HEADQUARTERS</small></span></a>
        <div className="workspace-label">WORKSPACE</div>
        <button className="nav-item active"><Building2 size={17} /> Office overview</button>
        <button className="nav-item" onClick={() => setActiveDepartment("All")}><Users size={17} /> AI workforce <span>{agents.length}</span></button>
        <button className="nav-item" onClick={() => setSelectedId("ceo")}><Activity size={17} /> Command center</button>
        <div className="workspace-label department-label">DEPARTMENTS</div>
        {departments.map((department) => <button key={department} className={"department-link " + (activeDepartment === department ? "chosen" : "")} onClick={() => setActiveDepartment(department)}><i style={{ background: agents.find((agent) => agent.department === department)?.color ?? "#e9bd72" }} />{department}</button>)}
        <div className="sidebar-bottom"><div className="connection-card"><span className="connection-icon"><Zap size={15} /></span><div><strong>AI runtime</strong><small>{runtimeStatus} · {runtimeMode}</small></div><span className="status-dot" /></div><div className="profile"><div className="avatar">N</div><div><strong>Workspace owner</strong><small>Administrator</small></div><CircleHelp size={16} /></div></div>
      </aside>

      <section className="main-content">
        <header className="topbar"><div><div className="eyebrow">YOUR VIRTUAL COMPANY</div><h1>Office overview</h1></div><div className="top-actions"><span className="system-status"><i /> SYSTEM READY</span><button className="icon-button" aria-label="Help"><CircleHelp size={18} /></button><div className="user-avatar">N</div></div></header>

        <section className="welcome-row"><div><div className="welcome-kicker"><Sparkles size={14} /> YOUR AI WORKFORCE, IN ONE PLACE</div><h2>Good work starts with a great team.</h2><p>Meet your agents, see what they’re working on, and give your next instruction.</p></div><button className="primary-button" onClick={() => setSelectedId("ceo")}><Plus size={16} /> New instruction</button></section>

        <section className="stats-grid">
          <Stat icon={<Users size={17} />} label="Total workforce" value={String(agents.length).padStart(2, "0")} note="Across 5 departments" />
          <Stat icon={<Activity size={17} />} label="Active agents" value={String(activeCount).padStart(2, "0")} note="Currently on assignment" />
          <Stat icon={<CheckCircle2 size={17} />} label="Departments" value="05" note="Specialist teams" />
          <Stat icon={<Cpu size={17} />} label="Runtime" value={runtimeStatus === "Connected" || runtimeStatus === "Configured" ? "Online" : "Setup"} note={runtimeMode === "direct-http" ? "Direct HTTP adapter" : runtimeMode === "openai-compatible" ? "Hosted model API" : "Add runtime credentials"} />
        </section>

        <div className="section-heading"><div><h3><Building2 size={17} /> Explore your office</h3><p>A shared space for your AI employees</p></div><span className="floor-tag">HEADQUARTERS · FLOOR 01</span></div>
        <div className="office-layout">
          <section className="office-panel"><OfficeScene selectedId={selected.id} onSelect={setSelectedId} /></section>
          <aside className="team-panel"><div className="panel-heading"><div><h3>Team directory</h3><p>{visibleAgents.length} employees</p></div><button className="more-button" onClick={() => setActiveDepartment("All")}>View all <ArrowUpRight size={14} /></button></div>
            <div className="team-filters"><button className={activeDepartment === "All" ? "filter active-filter" : "filter"} onClick={() => setActiveDepartment("All")}>All</button>{departments.map((department) => <button key={department} className={activeDepartment === department ? "filter active-filter" : "filter"} onClick={() => setActiveDepartment(department)}>{department === "Engineering" ? "Eng." : department}</button>)}</div>
            <div className="team-list">{visibleAgents.map((agent) => <AgentRow key={agent.id} agent={agent} selected={selected.id === agent.id} onClick={() => setSelectedId(agent.id)} />)}</div>
          </aside>
        </div>

        <section className="bottom-grid">
          <div className="activity-panel"><div className="panel-heading"><div><h3>Work in progress</h3><p>Current assignments across the office</p></div><span className="live-pill"><i /> LIVE</span></div><div className="work-items">{agents.filter((agent) => agent.status === "working").slice(0, 4).map((agent) => <div className="work-item" key={agent.id}><span className="work-avatar" style={{ background: agent.color }}>{agent.name[0]}</span><div><strong>{agent.task}</strong><small>{agent.name} · {agent.department}</small></div><span className="working-label">In progress</span></div>)}</div></div>
          <div className="chat-panel"><div className="panel-heading"><div><h3><MessageSquare size={16} /> Talk to {selected.name}</h3><p>{selected.title}</p></div><span className="agent-presence"><i /> {selected.status}</span></div><div className="chat-messages">{currentMessages.map((message, index) => <div key={index} className={"chat-bubble " + message.role}>{message.content}</div>)}{sending && <div className="chat-bubble assistant typing">Thinking…</div>}</div>{error && <p className="chat-error">{error}</p>}<form className="chat-composer" onSubmit={(event) => { event.preventDefault(); void sendMessage(); }}><input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={"Message " + selected.name + "…"} aria-label="Message your AI employee" /><button disabled={sending || !draft.trim()} aria-label="Send message"><Send size={16} /></button></form><div className="chat-footnote"><Bot size={13} /> Requires an AI runtime configured in server environment.</div></div>
        </section>
        <TaskBoard />
        <footer className="footer"><span>NEXUS AI OFFICE</span><span>Built for thoughtful human + AI collaboration</span></footer>
      </section>
    </main>
  );
}

function Stat({ icon, label, value, note }: { icon: React.ReactNode; label: string; value: string; note: string }) {
  return <div className="stat-card"><span className="stat-icon">{icon}</span><span className="stat-label">{label}</span><strong>{value}</strong><small>{note}</small></div>;
}

function AgentRow({ agent, selected, onClick }: { agent: Agent; selected: boolean; onClick: () => void }) {
  return <button className={"agent-row " + (selected ? "selected-agent" : "")} onClick={onClick}><span className="agent-avatar" style={{ background: agent.color }}>{agent.name[0]}</span><span className="agent-copy"><strong>{agent.name}</strong><small>{agent.title}</small></span><span className={"agent-status " + agent.status}><i />{agent.status}</span><ChevronRight size={15} className="agent-chevron" /></button>;
}