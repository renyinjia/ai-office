# NEXUS AI Office

A customizable multi-agent virtual headquarters, rebuilt on a Next.js + TypeScript foundation and inspired by Claw3D's separation of office UI from agent runtime.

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

## Connect an AI model

The chat API uses an OpenAI-compatible `/chat/completions` endpoint. Set these values in `.env.local`:

```env
AI_BASE_URL=https://api.openai.com/v1
AI_API_KEY=your_server_side_key
AI_MODEL=your-model-name
```

Restart the development server after changing environment variables. Keep API keys on the server; never prefix them with `NEXT_PUBLIC_`.

Without runtime credentials, the office UI and employee directory still work, and chat displays a configuration message rather than pretending to call a model.

## Architecture

- `app/page.tsx`: office dashboard, employee directory, task overview and chat UI.
- `components/OfficeScene.tsx`: interactive 3D office built with React Three Fiber and Drei.
- `app/api/chat/route.ts`: server-side OpenAI-compatible chat adapter. Provider secrets never reach the browser.
- `lib/agents.ts`: employee registry, departments and per-agent system instructions.

## Next milestones

1. Add a durable agent runtime adapter (OpenClaw / Hermes / custom runtime).
2. Add persistent tasks, sessions and agent activity events.
3. Add approvals and human-in-the-loop controls for actions.
4. Add skills catalog and controlled tool permissions.
5. Add real-time office presence over WebSockets.

## Security notes

The initial chat adapter only forwards text to a configured model endpoint. It does not execute tools, access repositories, send email, or perform external actions. Add explicit permission checks and approval flows before enabling those capabilities.
