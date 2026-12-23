# Voice Canvas

Excalidraw you can talk to. Hold `Alt + Space`, describe a diagram, release, and editable shapes and arrows appear on the canvas. Everything stays editable by hand.

<!-- Add your demo GIF here once recorded: ![Voice Canvas demo](docs/demo.gif) -->

## Features

- Embedded Excalidraw canvas with full manual editing intact
- Floating command bar for typing or voice, with live transcript before running
- Push-to-talk with `Alt + Space` (ignores key repeat) and clickable mic fallback
- Typed actions: `add_shape`, `add_arrow`, `update_element`, `move_element`, `delete_element`, `select_elements`, `insert_between`, and `clarify`
- Reference resolution by element id, label (e.g., `the database`), `selection`, or `all`
- Deterministic layered auto layout for multi-element diagrams
- One undo step per command (`Ctrl+Z` / `Ctrl+Shift+Z`)
- Local storage autosave and theme persistence (light and dark)
- Export to PNG, SVG, and `.excalidraw`

## Setup

Requirements: Node.js 20+ and `npm`.

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` from `.env.example` and add your Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey):

   ```env
   GEMINI_API_KEY=your_key_here
   LLM_PROVIDER=gemini
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```

3. Start the dev server:

   ```bash
   npm run dev
   ```

4. Open `http://localhost:3000`.

## Scripts

- `npm run dev` — start Next.js development server
- `npm run build` — production build
- `npm run start` — run production build
- `npm run lint` — run ESLint
- `npm run typecheck` — run TypeScript compiler check
- `npm run test` — run Vitest unit tests
- `npm run format` — format code with Prettier
- `npm run format:check` — check formatting

## Architecture

1. Speech or typing lands in the command bar as editable text.
2. On submit, the client sends the command and a compact canvas snapshot (`id`, `type`, `label`, `color`, bounds, arrow endpoints, and `selectedIds`) to `POST /api/command`.
3. The route handler builds a prompt from `lib/llm/prompts.ts` and calls the LLM provider in `lib/llm/provider.ts`. The API key stays server-side only.
4. Both the server and client validate the returned JSON with Zod (`lib/actions/schema.ts`). Invalid or unknown actions are dropped and reported.
5. The executor (`lib/actions/executor.ts`) runs layered auto layout (`lib/layout/auto-layout.ts`) for multi-element diagrams and commits the entire command to Excalidraw in a single `updateScene` call with `captureUpdate: "IMMEDIATELY"` for one-step undo.

## Folder layout

- `app/` — Next.js App Router pages, global styles, and `app/api/command/route.ts`
- `components/` — UI shell, Excalidraw wrapper, command bar, status pill, export menu, push-to-talk hook
- `lib/actions/` — Zod action schema, compact snapshot builder, reference resolver, executor
- `lib/layout/` — deterministic layered auto layout
- `lib/llm/` — prompt template and swappable LLM provider wrapper
- `lib/speech/` — speech provider interface and Web Speech API implementation
- `lib/storage.ts` — local storage autosave helpers
- `lib/export.ts` — PNG, SVG, and `.excalidraw` export helpers
- `tests/` — Vitest unit tests

## Deploying to Vercel

1. Push the repository to GitHub and import it in Vercel.
2. Set the environment variables in Vercel project settings:
   - `GEMINI_API_KEY`
   - `LLM_PROVIDER=gemini`
   - `GEMINI_MODEL=gemini-3.5-flash-lite`
3. Deploy. No database or external storage is required.

## Notes

- Speech recognition uses the browser Web Speech API, which works best in Chrome and Edge. Unsupported browsers and blocked microphones fall back cleanly to typing.
- `next/font` downloads Inter during build when not cached locally.

## Attribution

The drawing canvas is [Excalidraw](https://excalidraw.com/), open source under the MIT license. Voice Canvas adds the voice, command, layout, and action layer on top.
