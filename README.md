# NEXUS AI Office

A customizable multi-agent virtual headquarters built with Next.js, TypeScript, React Three Fiber and Three.js. The UI is designed to remain separate from the agent runtime, following the architectural direction of Claw3D.

## Requirements

- Node.js 20+
- npm 10+

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

## Connect a runtime

### Direct HTTP runtime (recommended for a Claw3D-style integration)

Set the following in `.env.local`:

```env
AI_RUNTIME=direct-http
AI_RUNTIME_BASE_URL=http://localhost:3001
AI_RUNTIME_TOKEN=
AI_RUNTIME_MODEL=default
```

The runtime must provide `GET /health`, `GET /registry`, `GET /state`, and `POST /v1/chat/completions`. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the contract.

### OpenAI-compatible chat provider

Alternatively, leave direct mode off and set:

```env
AI_BASE_URL=https://api.openai.com/v1
AI_API_KEY=your_server_side_key
AI_MODEL=your-model-name
```

API keys and runtime tokens must remain server-side; never prefix them with `NEXT_PUBLIC_`.

## Architecture

- `app/page.tsx`: office dashboard, employee directory, task overview and chat UI.
- `components/OfficeScene.tsx`: interactive 3D office built with React Three Fiber and Drei.
- `app/api/`: same-origin server API routes.
- `lib/runtime.ts`: server-only runtime adapter and provider selection.
- `lib/agents.ts`: local employee registry and role prompts.

The direct HTTP adapter is not a native OpenClaw Gateway WebSocket client. It establishes the server-side adapter boundary so a protocol-specific gateway adapter can be added safely.

## Security notes

The current chat adapter only forwards text to a configured model endpoint. It does not execute tools, access repositories, send email, or perform external actions. Add explicit permissions and human approval before enabling those capabilities.
