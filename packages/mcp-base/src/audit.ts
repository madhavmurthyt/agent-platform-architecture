import pino from "pino";

const logger = pino({ name: "mcp-audit" });

const SENSITIVE_KEYS = new Set(["email", "password", "token", "secret"]);

export interface AuditEvent {
  tool: string;
  tenantId: string;
  args: Record<string, unknown>;
  durationMs: number;
  outcome: "success" | "error";
  error?: string;
}

export function maskPii(
  args: Record<string, unknown>,
): Record<string, unknown> {
  const masked: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(args)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      masked[key] = "[REDACTED]";
    } else if (typeof value === "string" && value.length > 50) {
      masked[key] = "[REDACTED]";
    } else {
      masked[key] = value;
    }
  }
  return masked;
}

export function audit(event: AuditEvent): void {
  logger.info({ ...event, args: maskPii(event.args) });
}
