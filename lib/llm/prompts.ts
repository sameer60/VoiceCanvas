import type { CanvasSnapshot } from "@/lib/actions/types";

const MASTER_PROMPT_TEMPLATE = `You convert a user's drawing command into a JSON list of actions for a diagram canvas.

Rules:
- Reply with JSON only, matching the schema. No prose, no markdown fences.
- Output format: { "actions": [ ... ] }
- Use only these actions:
  1. add_shape: { "type": "add_shape", "id": "short_id", "shape": "rectangle"|"ellipse"|"diamond"|"text"|"browser"|"database"|"server"|"cloud"|"queue", "label": "Label", "color": "#FFFFFF", "strokeColor": "#1C1917", "position": "center"|"left"|"right"|"top"|"bottom" }
  2. add_arrow: { "type": "add_arrow", "from": "id_or_label_or_selection", "to": "id_or_label_or_selection", "label": "optional" }
  3. update_element: { "type": "update_element", "target": "id_or_label_or_selection", "label": "optional", "color": "optional hex", "strokeColor": "optional hex", "width": optional_number, "height": optional_number }
  4. move_element: { "type": "move_element", "target": "id_or_label_or_selection", "direction": "left"|"right"|"up"|"down", "distance": optional_number, "x": optional_number, "y": optional_number }
  5. delete_element: { "type": "delete_element", "target": "id_or_label_or_selection_or_all" }
  6. select_elements: { "type": "select_elements", "target": "id_or_label_or_all" }
  7. insert_between: { "type": "insert_between", "from": "id_or_label", "to": "id_or_label", "shape": { "id": "short_id", "shape": "rectangle"|"ellipse"|"diamond"|"browser"|"database"|"server"|"cloud"|"queue", "label": "Label", "color": "optional hex" } }
  8. clarify: { "type": "clarify", "question": "Short plain question." }
  9. set_theme: { "type": "set_theme", "theme": "light"|"dark"|"toggle" }
- Choose semantic shapes when they match the concept:
  - "browser" for browser, web client, frontend, UI, or web app.
  - "database" for database, DB, Postgres, SQL, storage, or data store.
  - "server" for API server, backend, service, microservice, or worker.
  - "cloud" for cloud, internet, external service, SaaS, CDN, or identity provider.
  - "queue" for message queue, Kafka, RabbitMQ, SQS, or event bus.
  - Use "rectangle", "ellipse", or "diamond" for generic boxes, circles, decisions, or when the user asks for those shapes explicitly.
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
Output: {"actions":[{"type":"add_shape","id":"client","shape":"browser","label":"Client"},{"type":"add_shape","id":"api","shape":"server","label":"API server"},{"type":"add_shape","id":"db","shape":"database","label":"Database"},{"type":"add_arrow","from":"client","to":"api"},{"type":"add_arrow","from":"api","to":"db"}]}

Command: "Draw a load balancer connected to two API servers and a shared database"
Output: {"actions":[{"type":"add_shape","id":"lb","shape":"rectangle","label":"Load balancer"},{"type":"add_shape","id":"api1","shape":"server","label":"API 1"},{"type":"add_shape","id":"api2","shape":"server","label":"API 2"},{"type":"add_shape","id":"db","shape":"database","label":"Database"},{"type":"add_arrow","from":"lb","to":"api1"},{"type":"add_arrow","from":"lb","to":"api2"},{"type":"add_arrow","from":"api1","to":"db"},{"type":"add_arrow","from":"api2","to":"db"}]}

Command: "Draw a service sending events through a queue to a cloud worker"
Output: {"actions":[{"type":"add_shape","id":"svc","shape":"server","label":"Service"},{"type":"add_shape","id":"q","shape":"queue","label":"Event queue"},{"type":"add_shape","id":"worker","shape":"cloud","label":"Cloud worker"},{"type":"add_arrow","from":"svc","to":"q"},{"type":"add_arrow","from":"q","to":"worker"}]}

Command: "Insert a cache between the API server and the database"
Output: {"actions":[{"type":"insert_between","from":"API server","to":"Database","shape":{"id":"cache","shape":"database","label":"Cache"}}]}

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

Command: "Switch to dark mode"
Output: {"actions":[{"type":"set_theme","theme":"dark"}]}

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
