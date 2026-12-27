# V2_PLAN.md

## Goal
Upgrade Voice Canvas v2 with:
1. **Rich composite architecture shapes** (starting with **Browser / Client** and **Database** matching the reference sketch, plus a small starter set) instead of plain rectangles, ellipses, and diamonds.
2. **Instant, local-first diagram templates** that use those rich shapes out of the box, so users can start from common architecture diagrams with one click and keep editing by voice or by hand.

No database, accounts, or new dependencies.

## Scope (v2)

### A. Rich composite shapes (semantic `ShapeKind`)
Extend `ShapeKindSchema` in `lib/actions/schema.ts` beyond `rectangle | ellipse | diamond | text`:
- **`browser`** (matches reference): outer rounded rectangle, horizontal title bar divider near the top, three small circular window dots in the top-left, and the centered label inside the body.
- **`database`** (matches reference): stacked cylindrical database icon with a top ellipse, three stacked segments (curved bottom arcs), subtle grey-tinted fill on the body bands by default (respecting custom `color`), a small circular indicator dot on each band, and the label placed cleanly underneath.
- **`server`**: tall or wide rounded chassis rectangle with 2–3 horizontal rack divider lines and small status dots, plus label.
- **`cloud`**: multi-arc cloud silhouette built from Excalidraw line/ellipse primitives, plus label.
- **`queue`**: rounded horizontal container with vertical divider bars representing queued slots, plus label.

Key architecture rules for composite shapes:
- **LLM still emits typed actions only.** Prompts in `lib/llm/prompts.ts` teach the model when to pick `database`, `browser`, `server`, `cloud`, `queue` (e.g., "Draw a client, an API server and a database" uses `browser`, `server`, `database`).
- **Built from native Excalidraw primitives** inside a dedicated helper module `lib/actions/shapes.ts` and linked with a shared `groupIds` entry so dragging, selecting, deleting, exporting (PNG/SVG/`.excalidraw`), and undo behave as a single logical unit.
- **Anchor element for arrows & references**: the primary outer shape (or hit box) carries the element ID/group mapping so `add_arrow`, `move_element`, `update_element`, `delete_element`, `select_elements`, and `insert_between` continue to work on composite shapes.
- **Snapshot stays compact**: `buildCanvasSnapshot` in `lib/actions/snapshot.ts` collapses grouped composite parts back into one logical entry (`id`, `type`, `label`, bounds) so the LLM never sees raw internal dots/lines.
- **Fallback**: `rectangle`, `ellipse`, `diamond`, and `text` stay supported unchanged.

### B. Built-in diagram templates
Four built-in diagram templates defined as typed `DiagramAction[]` arrays using the new semantic shapes:
1. **Three-tier app** — Client (`browser`), Load Balancer (`rectangle`), API Server (`server`), Cache (`database`), Database (`database`).
2. **Microservices** — API Gateway (`server`), Auth Service (`server`), Users Service (`server`), Orders Service (`server`), Message Queue (`queue`), Database (`database`).
3. **CI pipeline** — Git Push, Lint & Typecheck, Unit Tests, Build, Staging, Production.
4. **Auth flow** — Browser (`browser`), App Server (`server`), Identity Provider (`cloud`), Token Verify (`diamond`), Protected API (`server`), Session Store (`database`).

Template behavior:
- Template picker menu in the top bar (next to Export and theme toggle), following `DESIGN.md` tokens.
- One-click insertion through the existing `executeActions()` pipeline (`lib/actions/executor.ts`) so every template:
  - Uses deterministic layered auto layout (`lib/layout/auto-layout.ts`).
  - Places cleanly below existing content on a non-empty canvas (never overwrites).
  - Commits as a single undo step (`Ctrl+Z`).
  - Requires zero LLM calls and works offline.
- Zod validation check in unit tests to guarantee every template conforms to `DiagramActionSchema`.

## Out of scope / Deferred
From the PRD v2 ideas list (not part of this v2 plan):
- Mermaid import and export
- Shareable read-only links
- Command history panel
- Custom key binding in settings
- Server-side speech fallback (e.g. Whisper via Groq)
- Real-time collaboration

## Architecture
- `lib/actions/schema.ts` — Add `browser`, `database`, `server`, `cloud`, and `queue` to `ShapeKindSchema`.
- `lib/actions/shapes.ts` — Composite shape builders returning grouped Excalidraw element skeletons (shared `groupIds` + metadata/anchor element ID so arrows and edits target the whole shape).
- `lib/actions/executor.ts` — Delegate composite shapes to `lib/actions/shapes.ts`; update `move_element`, `update_element`, `delete_element`, and `select_elements` to operate on all elements sharing a composite shape's group ID.
- `lib/actions/snapshot.ts` — Collapse grouped composite elements into a single logical snapshot entry for the LLM.
- `lib/llm/prompts.ts` — Document the new `ShapeKind` values and update worked examples so voice/text commands automatically choose `browser`, `database`, `server`, `cloud`, and `queue`.
- `lib/templates/index.ts` — Template type definition (`id`, `name`, `description`, `actions: DiagramAction[]`) and the 4 static template definitions using the new composite shapes.
- `components/templates-menu.tsx` — Small dropdown menu component (same interaction and styling pattern as `components/export-menu.tsx`), keyboard accessible (`Escape` closes, visible focus rings, `aria-haspopup` / `aria-expanded`).
- `components/canvas-shell.tsx` — Wire `TemplatesMenu` into the top bar and pass an `onSelectTemplate` handler that calls `executeActions()` on the active scene, updates the canvas in one `updateScene` call with `captureUpdate: "IMMEDIATELY"`, fits the viewport, and shows a short notice in the existing status pill (`Inserted Three-tier app`).
- `tests/shapes.test.ts` — Unit tests verifying composite shape geometry, shared `groupIds`, anchor binding, snapshot collapsing, and group-aware move/update/delete.
- `tests/templates.test.ts` — Unit tests verifying:
  - Every template passes `CommandResponseSchema` / `DiagramActionSchema` validation.
  - Every `add_arrow` references valid shape IDs within the same template.
  - Executing each template produces the expected shapes, arrows, and non-overlapping layout coordinates on both an empty and a non-empty canvas.

## Dependencies
None. Uses existing `zod`, `lucide-react`, and UI primitives (`Button`).

## Milestones
1. **Composite shape schema & builders**: Extend `ShapeKindSchema`, build `lib/actions/shapes.ts` (`browser`, `database` matching the reference sketch, plus `server`, `cloud`, `queue`), wire into `executor.ts` and `snapshot.ts`, and add `tests/shapes.test.ts`.
2. **Prompt updates for semantic shapes**: Update `lib/llm/prompts.ts` and worked examples so commands like "draw a client and a database" produce `browser` and `database` shapes; update `tests/llm.test.ts`.
3. **Template definitions & tests**: Create `lib/templates/index.ts` with the 4 typed templates using the new shapes and `tests/templates.test.ts` validating schemas, arrow references, and executor output.
4. **Templates menu UI & shell integration**: Create `components/templates-menu.tsx` matching `DESIGN.md` and `components/export-menu.tsx`, wire into `components/canvas-shell.tsx` with single-step undo and status notice.
5. **Verify & polish**: Run `npm run lint`, `npm run typecheck`, `npm test`, and manually verify composite shapes and all 4 templates in the browser (light/dark themes, dragging/selecting groups, arrows, undo, non-empty canvas placement).

## Definition of done
- Lint, typecheck, and unit tests pass.
- All 4 templates render cleanly with readable spacing on empty and non-empty canvases.
- One `Ctrl+Z` removes an inserted template completely.
- Keyboard accessible and matches `DESIGN.md` (no new colors, gradients, emoji, or hype copy).
- Small, focused commits made in the imperative.
