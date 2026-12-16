# NEXUS runtime architecture

This project follows the key Claw3D architectural idea: the 3D office is a presentation and coordination surface, while agent intelligence belongs to a separately configured runtime.

## Current request flow

```text
Browser (Next.js dashboard + Three.js office)
  -> Next.js API routes
     -> OpenAI-compatible chat endpoint (configured by server environment)
```

The browser never receives the provider API key. The initial chat adapter is text-only and does not execute tools.

## Runtime endpoints

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/api/runtime/health` | GET | Service health and whether a model is configured |
| `/api/runtime/registry` | GET | Public agent directory metadata |
| `/api/runtime/state` | GET | Office presence and current assignment snapshot |
| `/api/chat` | POST | Send a message to one selected agent |

These are the NEXUS app's first-party runtime contract endpoints, not a claim of full OpenClaw Gateway compatibility.

## Agent configuration

The starter registry is in `lib/agents.ts`. Each agent has an ID, department, display metadata, and system prompt. Keep secrets and privileged tool configuration out of this public registry.

## Planned runtime adapters

A future adapter interface should normalize OpenClaw, Hermes, and custom HTTP runtimes behind server-side implementations. It should expose health, registry, state, chat, and (when supported) message/handoff operations. Each adapter must define authentication, timeout, error mapping, and capability negotiation.

## Safety and permissions

Before introducing agent tools or inter-agent handoffs:
- require explicit per-tool permissions;
- require human approval for external side effects;
- scope credentials to the minimum required access;
- record auditable activity events;
- validate every runtime response and user-supplied input;
- never expose provider credentials in client bundles or logs.
