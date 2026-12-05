// defineTool: wraps an MCP tool handler with validation, retry, audit, and error formatting.
//
// This is the main wrapper every MCP tool uses. It combines all the cross-cutting concerns:
//   1. Runs the handler inside withRetry (so transient failures are absorbed)
//   2. Measures duration and writes an audit log entry
//   3. On error, returns an MCP error result the model can read and act on
//      (not a stack trace — a message like "Workday rate-limited; retry in 2s")
//
// Parameters:
//   toolName: string — the name of the tool (for audit logging)
//   handler: (args: T) => Promise<MCP result> — the actual tool implementation
//
// Returns: a wrapped handler with the same signature that:
//   - Records start time
//   - Calls handler(args) inside withRetry
//   - On success: logs audit event with outcome "success", returns the result
//   - On error: logs audit event with outcome "error", returns MCP error format:
//     { content: [{ type: "text", text: error.message }], isError: true }
//
// The MCP error format is important: isError: true tells the model the tool failed,
// and the text message tells it WHY and what to do about it. The model can't read
// stack traces, but it can read "rate limited, narrow your query".
//
// Extract tenantId from args for audit: (args as { tenantId?: string }).tenantId ?? "unknown"
//
// TODO: implement defineTool<T>(toolName, handler) -> wrapped handler

import { withRetry } from "./retry.js";
import { audit } from "./audit.js";
import type { AuditEvent } from "./audit.js";

// TODO: implement defineTool that:
//   - takes toolName (string) and handler (async function)
//   - returns a new async function with the same args
//   - inside: record Date.now() as start time
//   - call handler(args) wrapped in withRetry(() => handler(args))
//   - on success: call audit() with tool, tenantId, args, durationMs, outcome: "success"
//   - return the handler's result
//   - on error (catch): call audit() with outcome: "error" and the error message
//   - return { content: [{ type: "text", text: errorMessage }], isError: true }
export {};
