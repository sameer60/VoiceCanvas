import type { CanvasSnapshot } from "@/lib/actions/schema";

const MASTER_PROMPT_TEMPLATE = `You convert a user's drawing command into a JSON list of actions for a diagram canvas.

Rules:
- Reply with JSON only, matching the schema. No prose, no markdown fences.
- Output format: { "actions": [ ... ] }
- Supported actions right now:
  1. { "type": "add_shape", "id": "short_id", "shape": "rectangle", "label": "Label", "color": "#FFFFFF", "position": "center" }
     - "position" is optional: "center", "left", "right", "top", or "bottom".
     - "color" is optional hex background color.
  2. { "type": "clarify", "question": "Short plain question." }
- Give every new shape a short temporary id.
- If the command is ambiguous, empty, or asks for something not supported yet, return a single clarify action with a short question.
- Never invent elements that were not requested.

Canvas snapshot:
{{snapshot}}

Selection:
{{selection}}

Examples:
{{examples}}

User command:
{{command}}`;

const WORKED_EXAMPLES = `Command: "Draw a rectangle labeled API server"
Output: {"actions":[{"type":"add_shape","id":"api","shape":"rectangle","label":"API server","position":"center"}]}

Command: "Add a box called Database on the right"
Output: {"actions":[{"type":"add_shape","id":"db","shape":"rectangle","label":"Database","position":"right"}]}

Command: "Draw it"
Output: {"actions":[{"type":"clarify","question":"What would you like me to draw?"}]}`;

export function buildCommandPrompt(
  command: string,
  snapshot: CanvasSnapshot,
  validationError?: string,
): string {
  const prompt = MASTER_PROMPT_TEMPLATE.replace(
    "{{snapshot}}",
    JSON.stringify(snapshot.elements),
  )
    .replace("{{selection}}", JSON.stringify(snapshot.selectedIds))
    .replace("{{examples}}", WORKED_EXAMPLES)
    .replace("{{command}}", command);

  if (!validationError) {
    return prompt;
  }

  return `${prompt}\n\nYour previous reply failed validation: ${validationError}\nReturn valid JSON only.`;
}
