import { withRetry } from "./retry.js";
import { audit } from "./audit.js";

export function defineTool<T extends Record<string, unknown>>(
  toolName: string,
  handler: (args: T) => Promise<{ content: { type: "text"; text: string }[]; structuredContent?: Record<string, unknown> }>,
) {
  return async (args: T) => {
    const start = Date.now();
    const tenantId = (args as { tenantId?: string }).tenantId ?? "unknown";

    try {
      const result = await withRetry(() => handler(args));
      audit({
        tool: toolName,
        tenantId,
        args,
        durationMs: Date.now() - start,
        outcome: "success",
      });
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      audit({
        tool: toolName,
        tenantId,
        args,
        durationMs: Date.now() - start,
        outcome: "error",
        error: message,
      });
      return {
        content: [{ type: "text" as const, text: message }],
        isError: true as const,
      };
    }
  };
}
