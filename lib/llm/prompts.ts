import type { CanvasSnapshot } from "@/lib/actions/schema";

const MASTER_PROMPT_TEMPLATE = `You convert a user's drawing command into a JSON list of actions for a diagram canvas.

Rules:
- Reply with JSON only, matching the schema. No prose, no markdown fences.
- Output format: { "actions": [ ... ] }
- Use only these actions:
  1. add_shape: { "type": "add_shape", "id": "short_id", "shape": "rectangle"|"ellipse"|"diamond"|"text", "label": "Label", "color": "#FFFFFF", "strokeColor": "#1C1917", "position": "center"|"left"|"right"|"top"|"bottom" }
  2. add_arrow: { "type": "add_arrow", "from": "id_or_label_or_selection", "to": "id_or_label_or_selection", "label": "optional" }
  3. update_element: { "type": "update_element", "target": "id_or_label_or_selection", "label": "optional", "color": "optional hex", "strokeColor": "optional hex", "width": optional_number, "height": optional_number }
  4. move_element: { "type": "move_element", "target": "id_or_label_or_selection", "direction": "left"|"right"|"up"|"down", "distance": optional_number, "x": optional_number, "y": optional_number }
  5. delete_element: { "type": "delete_element", "target": "id_or_label_or_selection_or_all" }
  6. select_elements: { "type": "select_elements", "target": "id_or_label_or_all" }
  7. insert_between: { "type": "insert_between", "from": "id_or_label", "to": "id_or_label", "shape": { "id": "short_id", "shape": "rectangle"|"ellipse"|"diamond", "label": "Label", "color": "optional hex" } }
  8. clarify: { "type": "clarify", "question": "Short plain question." }
- Give every new shape a short temporary id so arrows in the same reply can refer to it.
- Multi-element diagrams are positioned automatically, so focus on accurate ids, shapes, labels, and arrows.
- Refer to existing elements by their exact id from the canvas snapshot, "selection" when the user says "this"/"that"/"them"/"selected", or "all" when the user says "all"/"everything".
- If the command is ambiguous or refers to something missing from the canvas, return a single clarify action with a short question.
- Never invent elements that were not requested.

Canvas snapshot:
{{snapshot}}

Selection:
{{selection}}

Examples:
{{examples}}

User command:
{{command}}`;

const WORKED_EXAMPLES = `Command: "Draw a client, an API server and a database, connect them with arrows"
Output: {"actions":[{"type":"add_shape","id":"client","shape":"rectangle","label":"Client"},{"type":"add_shape","id":"api","shape":"rectangle","label":"API server"},{"type":"add_shape","id":"db","shape":"rectangle","label":"Database"},{"type":"add_arrow","from":"client","to":"api"},{"type":"add_arrow","from":"api","to":"db"}]}

Command: "Draw a load balancer connected to two API servers and a shared database"
Output: {"actions":[{"type":"add_shape","id":"lb","shape":"rectangle","label":"Load balancer"},{"type":"add_shape","id":"api1","shape":"rectangle","label":"API 1"},{"type":"add_shape","id":"api2","shape":"rectangle","label":"API 2"},{"type":"add_shape","id":"db","shape":"rectangle","label":"Database"},{"type":"add_arrow","from":"lb","to":"api1"},{"type":"add_arrow","from":"lb","to":"api2"},{"type":"add_arrow","from":"api1","to":"db"},{"type":"add_arrow","from":"api2","to":"db"}]}

Command: "Insert a cache between the API server and the database"
Output: {"actions":[{"type":"insert_between","from":"API server","to":"Database","shape":{"id":"cache","shape":"rectangle","label":"Cache"}}]}

Command: "Turn the selected box light blue and rename it Auth"
Output: {"actions":[{"type":"update_element","target":"selection","color":"#DBEAFE","label":"Auth"}]}

Command: "Move the database down"
Output: {"actions":[{"type":"move_element","target":"Database","direction":"down"}]}

Command: "Delete the cache"
Output: {"actions":[{"type":"delete_element","target":"Cache"}]}

Command: "Delete the selected elements"
Output: {"actions":[{"type":"delete_element","target":"selection"}]}

Command: "Select all elements"
Output: {"actions":[{"type":"select_elements","target":"all"}]}

Command: "Delete everything"
Output: {"actions":[{"type":"delete_element","target":"all"}]}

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
