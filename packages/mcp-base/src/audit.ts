// audit: structured JSON logging for every MCP tool call.
// One JSON line per tool invocation, written via pino logger.
//
// This is the single audit point for all MCP servers. Week 5 adds tracing here,
// Week 6 adds policy enforcement. Having one place means one integration, not 30.
//
// AuditEvent fields:
//   tool: string        — which tool was called (e.g. "find_learners")
//   tenantId: string    — which tenant made the request (for isolation auditing)
//   args: Record<string, unknown> — the input arguments, with PII masked
//   durationMs: number  — how long the call took
//   outcome: "success" | "error" — did it succeed or fail
//   error?: string      — error message if outcome is "error"
//
// PII masking: replace any string value longer than 50 chars with "[REDACTED]"
// and replace any field named "email", "password", "token", "secret" with "[REDACTED]".
// This prevents sensitive data from ending up in logs.
//
// Use pino for the logger: import pino from "pino";
// Create a module-level logger: const logger = pino({ name: "mcp-audit" });
// Log with: logger.info(auditEvent);
//
// TODO: define AuditEvent interface
// TODO: implement maskPii(args) -> Record<string, unknown>
// TODO: implement audit(event: AuditEvent) -> void

import pino from "pino";

// TODO: create pino logger with name "mcp-audit"

// TODO: define AuditEvent interface with the fields listed above

// TODO: implement maskPii that takes args object and returns a copy with PII masked
//   - clone the args (don't mutate the original)
//   - for each key: if key is "email"/"password"/"token"/"secret", replace value with "[REDACTED]"
//   - for each string value: if length > 50, replace with "[REDACTED]"

// TODO: implement audit(event: AuditEvent) -> void
//   - mask the args
//   - log the event as one JSON line via pino
export {};
