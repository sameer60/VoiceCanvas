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