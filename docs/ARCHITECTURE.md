# NEXUS runtime architecture

NEXUS keeps the office UI separate from agent intelligence. The browser talks to same-origin Next.js routes; server-side adapters communicate with the configured runtime. Credentials never enter the client bundle.

## Request flow

```text
Browser (Next.js dashboard + Three.js office)
  -> NEXUS server API
     -> Runtime adapter
        -> Direct HTTP runtime OR OpenAI-compatible chat provider
```

## Runtime modes

### Direct HTTP runtime (Claw3D-style contract)

Set `AI_RUNTIME=direct-http` and `AI_RUNTIME_BASE_URL`. Optional bearer authentication is configured with `AI_RUNTIME_TOKEN`. The runtime should implement:

| Endpoint | Method | Contract |
| --- | --- | --- |
| `/health` | GET | Runtime health JSON |
| `/registry` | GET | Agent registry JSON |
| `/state` | GET | Office / agent / task state JSON |
| `/v1/chat/completions` | POST | OpenAI-compatible chat completion response |

The chat endpoint receives a model name and system/user/assistant messages. Set `AI_RUNTIME_MODEL` if the runtime expects a specific model identifier.

### OpenAI-compatible provider

If direct HTTP mode is not selected, set `AI_BASE_URL`, `AI_API_KEY`, and `AI_MODEL`. NEXUS sends chat requests server-side to `/chat/completions`.

## NEXUS API

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/api/runtime/health` | GET | Runtime mode and connection status |
| `/api/runtime/registry` | GET | Current agent directory |
| `/api/runtime/state` | GET | Office presence and assignment snapshot |
| `/api/chat` | POST | Send a message to a selected employee |

## Internal collaboration layer\n\n`GET /api/tasks` lists task records. `POST /api/tasks` creates an assignment with a validated local agent owner. `PATCH /api/tasks` updates status or hands a task to another specialist. Each task records a small event history for creation, start, completion, blocking, and handoff. The current implementation stores records in process memory (shared across hot reloads in one process), so records reset on restart and are not shared across serverless instances. Add a durable shared database before multi-instance production deployment. Handoffs are currently explicit ownership changes; they do not invoke another model or execute external tools.\n\n## Agent configuration

The starter local registry and role prompts live in `lib/agents.ts`. The direct runtime may return its own registry/state payloads. Treat remote runtime data as untrusted: validate it before rendering or acting on it.

## Security and operational controls

- Keep runtime URLs and tokens in server-only environment variables.
- Use HTTPS when connecting to a remote runtime.
- Restrict runtime network access to trusted services; do not accept runtime URLs from browser input.
- Before enabling autonomous agent execution or external side effects, add explicit permissions, human approval, durable audit events, timeouts, and capability negotiation. The current task board only tracks internal assignments and manual handoffs.
- The initial chat adapter is text-only; it does not execute tools or perform external actions.

## Compatibility note

This adapter implements a documented, generic HTTP contract inspired by Claw3D's direct-runtime boundary. It is not a native OpenClaw Gateway WebSocket client. A dedicated gateway adapter can be added separately once its authentication and protocol version are selected.
