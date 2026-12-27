import type { DiagramAction } from "@/lib/actions";

export interface DiagramTemplate {
  id: string;
  name: string;
  description: string;
  actions: readonly DiagramAction[];
}

export const DIAGRAM_TEMPLATES: readonly DiagramTemplate[] = [
  {
    id: "three-tier-app",
    name: "Three-tier app",
    description: "Browser, load balancer, API server, cache, and database",
    actions: [
      { type: "add_shape", id: "client", shape: "browser", label: "Client" },
      {
        type: "add_shape",
        id: "lb",
        shape: "rectangle",
        label: "Load Balancer",
      },
      { type: "add_shape", id: "api", shape: "server", label: "API Server" },
      { type: "add_shape", id: "cache", shape: "database", label: "Cache" },
      { type: "add_shape", id: "db", shape: "database", label: "Database" },
      { type: "add_arrow", from: "client", to: "lb" },
      { type: "add_arrow", from: "lb", to: "api" },
      { type: "add_arrow", from: "api", to: "cache" },
      { type: "add_arrow", from: "api", to: "db" },
    ],
  },
  {
    id: "microservices",
    name: "Microservices",
    description: "API gateway, services, message queue, and database",
    actions: [
      {
        type: "add_shape",
        id: "gateway",
        shape: "server",
        label: "API Gateway",
      },
      { type: "add_shape", id: "auth", shape: "server", label: "Auth Service" },
      {
        type: "add_shape",
        id: "users",
        shape: "server",
        label: "Users Service",
      },
      {
        type: "add_shape",
        id: "orders",
        shape: "server",
        label: "Orders Service",
      },
      {
        type: "add_shape",
        id: "queue",
        shape: "queue",
        label: "Message Queue",
      },
      { type: "add_shape", id: "db", shape: "database", label: "Database" },
      { type: "add_arrow", from: "gateway", to: "auth" },
      { type: "add_arrow", from: "gateway", to: "users" },
      { type: "add_arrow", from: "gateway", to: "orders" },
      { type: "add_arrow", from: "orders", to: "queue" },
      { type: "add_arrow", from: "users", to: "db" },
      { type: "add_arrow", from: "queue", to: "db" },
    ],
  },
  {
    id: "ci-pipeline",
    name: "CI pipeline",
    description: "Git push through lint, tests, build, staging, and production",
    actions: [
      { type: "add_shape", id: "git", shape: "rectangle", label: "Git Push" },
      {
        type: "add_shape",
        id: "lint",
        shape: "rectangle",
        label: "Lint & Typecheck",
      },
      {
        type: "add_shape",
        id: "tests",
        shape: "rectangle",
        label: "Unit Tests",
      },
      { type: "add_shape", id: "build", shape: "server", label: "Build" },
      { type: "add_shape", id: "staging", shape: "cloud", label: "Staging" },
      { type: "add_shape", id: "prod", shape: "cloud", label: "Production" },
      { type: "add_arrow", from: "git", to: "lint" },
      { type: "add_arrow", from: "lint", to: "tests" },
      { type: "add_arrow", from: "tests", to: "build" },
      { type: "add_arrow", from: "build", to: "staging" },
      { type: "add_arrow", from: "staging", to: "prod" },
    ],
  },
  {
    id: "auth-flow",
    name: "Auth flow",
    description: "Browser, app server, identity provider, and session store",
    actions: [
      { type: "add_shape", id: "browser", shape: "browser", label: "Browser" },
      { type: "add_shape", id: "app", shape: "server", label: "App Server" },
      {
        type: "add_shape",
        id: "idp",
        shape: "cloud",
        label: "Identity Provider",
      },
      {
        type: "add_shape",
        id: "verify",
        shape: "diamond",
        label: "Token Verify",
      },
      {
        type: "add_shape",
        id: "api",
        shape: "server",
        label: "Protected API",
      },
      {
        type: "add_shape",
        id: "sessions",
        shape: "database",
        label: "Session Store",
      },
      { type: "add_arrow", from: "browser", to: "app" },
      { type: "add_arrow", from: "app", to: "idp" },
      { type: "add_arrow", from: "idp", to: "verify" },
      { type: "add_arrow", from: "verify", to: "api" },
      { type: "add_arrow", from: "api", to: "sessions" },
    ],
  },
];

export function getTemplateById(id: string): DiagramTemplate | undefined {
  return DIAGRAM_TEMPLATES.find((template) => template.id === id);
}
