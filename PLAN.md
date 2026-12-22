## PLAN.md

```markdown
# PLAN.md

## Product
Voice Canvas is Excalidraw you can talk to. Hold a key, say what to draw, release, and the diagram appears. Everything stays editable by hand.

## v1 scope
- Excalidraw canvas, full manual editing intact
- Command bar for typing and voice, transcript shown before running
- Push to talk: hold Alt plus Space, ignore key repeat
- Create: shapes, labels, arrows between named elements, multi-element diagrams
- Edit: move, resize, recolor, rename, delete, insert between two elements
- Reference resolution: the database, that box, the blue one
- One undo step per command
- Auto layout for new diagrams
- Export PNG, SVG, native file
- Status states: idle, listening, transcribing, thinking, done, error
- Autosave to local storage. No database, no accounts.

## Not in v1
Collaboration, accounts, cloud storage, mobile editing.

## Request flow
1. User holds the key or types in the command bar.
2. Speech becomes text in the command bar.
3. On submit, client sends text plus a compact canvas snapshot to the route handler. The snapshot has element ids, types, labels, positions and selection only.
4. Route handler builds the prompt from the master template, the snapshot and the user text, then calls the LLM.
5. LLM returns a JSON list of actions.
6. Client validates with Zod.
7. Executor applies actions through the Excalidraw imperative API as one undoable step.
8. Layout module positions new elements.

## Actions
add_shape, add_arrow, update_element, move_element, delete_element, insert_between, clarify. Targets are an element id, a label match, or the word selection.

## Milestones
1. Foundation: Next.js, strict TypeScript, Tailwind, shadcn, lint, Excalidraw rendering client-side, design tokens.
2. Command bar and push to talk, with live transcript and status indicator. No AI yet.
3. First action end to end: route handler, Gemini, Zod, executor creates one labelled rectangle.
4. Full action set with reference resolution.
5. Multi-element diagrams, auto layout, single-step undo.
6. Polish: empty and error states, themes, accessibility, export, performance.
7. Ship: tests, Vercel deploy, README with demo GIF, design write-up.

## Definition of done for any task
Lint, typecheck and tests pass. Behaviour checked in the browser. No unrelated changes. Commit made.

## Success criteria
- New user draws a three-box diagram by voice in under thirty seconds.
- At least 90 percent of the fixed test commands give the right result.
- Key release to elements on canvas under three seconds.
- Lighthouse above 90 for performance and accessibility.
```