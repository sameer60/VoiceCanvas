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