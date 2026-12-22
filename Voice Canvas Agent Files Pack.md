# Voice Canvas: Agent Files Pack

Copy each section into its own file at the repo root. File names are in the section headings. The full PRD is in the separate PRD doc, so PLAN.md here is the short working version the agent reads on every task.

## AGENTS.md

```markdown
# AGENTS.md

You are helping build Voice Canvas: a diagram app where users talk or type commands and diagrams appear on an embedded Excalidraw canvas. Read PLAN.md before every task.

## Ground rules
- Work on one milestone at a time. Never start the next one unasked.
- For any non-trivial task, write a short plan first and wait for approval before coding.
- Make small changes. One focused task per prompt.
- After every change, run lint, typecheck and tests. Report the result honestly. Never say it works without running it.
- Do not add a dependency without asking. Say what it is and why.
- Do not refactor files you were not asked to touch.
- If something is ambiguous, ask. Do not guess.

## Stack
- Next.js App Router, TypeScript strict, no any.
- Excalidraw package, loaded client-side only with a dynamic import and ssr false.
- Tailwind CSS plus shadcn/ui. Zustand for state. Zod for validation.
- Vitest for unit tests, Playwright for a few end-to-end flows.

## Architecture rules
- The LLM never writes Excalidraw elements. It returns typed actions only. Our executor turns actions into elements.
- Every LLM response is validated with Zod before use. Invalid actions are dropped and reported.
- The API key lives only in the server route handler. Never expose it to the browser.
- LLM calls go through one provider function in lib/llm so providers can be swapped.
- Speech goes through a provider interface in lib/speech.
- One user command equals one undo step.

## Folder layout
- app/ : pages and the API route
- components/ : UI components, small and named for what they do
- lib/actions/ : action schema and executor
- lib/layout/ : auto layout
- lib/speech/ : speech interface and browser implementation
- lib/llm/ : provider wrapper and prompt files
- store/ : Zustand store
- tests/ : unit and e2e tests

## Code style
- Small functions, clear names, no dead code, no commented-out code.
- Comments explain why, not what.
- No console.log left behind.
- Handle every error path with a real message for the user.

## UI rules
- Use only the tokens in DESIGN.md. No new colors, no gradients, no glows, no purple, no emoji in the interface.
- Interface copy is plain and short. No hype, no exclamation marks.
- Every component needs empty, loading, error and success states where they apply.
- Keyboard accessible, visible focus rings, respect reduced motion.

## Git
- Small commits with clear messages in the imperative, for example: Add push to talk hook.
- Never commit secrets. Keep .env.local out of git and maintain .env.example.
```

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

## DESIGN.md

```markdown
# DESIGN.md

## Principles
Quiet interface around a hand-drawn canvas. Restraint over decoration. Professional, calm, fast.

## Forbidden
Gradients, glows, glassmorphism, purple or neon colors, decorative icons, bouncy animation, emoji, marketing language inside the app.

## Colors (light)
- background: #FAFAF9
- surface: #FFFFFF
- border: #E7E5E4
- text: #1C1917
- text-muted: #78716C
- accent: #1C1917 (charcoal)
- recording: #B4443C (muted red, used only for the recording state)

## Colors (dark)
- background: #121212
- surface: #1A1A1A
- border: #2A2A2A
- text: #EDEDED
- text-muted: #A3A3A3
- accent: #EDEDED
- recording: #D9645B

Check contrast for every text and background pair. Aim for WCAG AA at least.

## Type
- Interface font: Inter. Mono for the key hint: system monospace.
- Sizes: 12, 14, 16, 20, 24. Weights: 400, 500, 600.

## Spacing and shape
- Spacing scale: 4, 8, 12, 16, 24, 32, 48.
- Radius: 6 for controls, 12 for the command bar.
- Borders are 1px. Shadows are one soft, low shadow for the floating command bar only.

## Motion
- 150 to 200 ms, ease-out. Fade for new elements. A slow subtle pulse on the recording dot. Respect reduced motion.

## Layout
- Slim top bar: app name left, export and theme toggle right.
- Full-width canvas below.
- Command bar floating at bottom center, with mic button, text input and a small key hint beneath.
- Status pill above the command bar: Listening, Transcribing, Thinking, Done, or an error message.

## Copy
Plain and short. Examples: Hold Alt + Space to talk. Microphone access is blocked. Type your command instead. Could not understand that. Try rephrasing.

## Empty state
A blank canvas with three example commands shown in the command bar area, for instance: Draw a client, an API server and a database. Click one to run it.
```

## SKILLS.md

```markdown
# SKILLS.md

Reusable procedures for the agent. Follow the matching one whenever the task fits.

## Skill: add a new action type
1. Add the Zod schema in lib/actions/schema.ts.
2. Add the executor handler in lib/actions/executor.ts.
3. Add the action and two worked examples to the master prompt in lib/llm/prompts.
4. Add unit tests: valid input, invalid input, target not found.
5. Add three commands to the prompt test set.
6. Run lint, typecheck and tests.

## Skill: change the master prompt
1. Edit the prompt file only. Do not inline prompts in code.
2. Run the full test command set and compare to the previous results.
3. Report any command that got worse. Do not merge a regression.

## Skill: add a UI component
1. Check DESIGN.md. Use tokens only.
2. Build all states: default, hover, focus, disabled, loading, error where they apply.
3. Make it keyboard accessible with a visible focus ring.
4. Test in light and dark themes.
5. Keep it under about 150 lines. Split if larger.

## Skill: integrate or upgrade Excalidraw
1. Check the installed version and the changelog.
2. Keep it client-side only.
3. Touch the scene only through the imperative API.
4. Verify undo, export and autosave still work.

## Skill: swap the LLM or speech provider
1. Implement the existing interface. Do not change callers.
2. Keep keys in environment variables, server side.
3. Add the new variable to .env.example.
4. Run the prompt test set against the new provider and report accuracy.

## Skill: debugging
1. Reproduce first. Write down the exact steps.
2. Find the root cause before changing code.
3. Fix the cause, not the symptom. Add a test that would have caught it.

## Skill: before finishing any task
Run lint, typecheck and tests. Check the behaviour in the browser. List the files changed. Suggest a commit message. Stop and wait.
```

## PROMPTS.md: master prompt template

```markdown
# Master prompt (v1)

You convert a user's drawing command into a JSON list of actions for a diagram canvas.

Rules:
- Reply with JSON only, matching the schema. No prose.
- Use only these actions: add_shape, add_arrow, update_element, move_element, delete_element, insert_between, clarify.
- Give every new shape a short temporary id so arrows can refer to it.
- Refer to existing elements by the ids in the canvas snapshot.
- If the command is ambiguous or refers to something not on the canvas, return a single clarify action with a short question.
- Never invent elements that are not needed.

Canvas snapshot:
{{snapshot}}

Selection:
{{selection}}

Examples:
{{examples}}

User command:
{{command}}
```

At runtime the code fills the double-brace slots and sends the result. The user never writes a prompt. Keep five to ten worked examples in the examples slot, including one create, one edit, one insert between, and one clarify.

## .env.example

```markdown
GEMINI_API_KEY=
LLM_PROVIDER=gemini
```

## Kickoff prompt for Milestone 1

```markdown
Read AGENTS.md, PLAN.md and DESIGN.md. We are doing Milestone 1 only: Foundation.
First write a short plan and wait for my approval. Do not write code yet.
Scope: Next.js App Router with strict TypeScript, Tailwind, shadcn/ui, ESLint, Prettier, Excalidraw rendering client-side only, and design tokens from DESIGN.md as CSS variables. No AI, no voice yet.
```

## Suggested order

1. Create the repo and add these files.
2. Run the Milestone 1 kickoff prompt.
3. Review the plan, approve it, then review each diff before committing.
4. Repeat milestone by milestone.
