// withRetry: exponential backoff with jitter for MCP tool calls.
// Retries ONLY on: timeouts (no status), 429 (rate-limited), 5xx (server error).
// Does NOT retry: 4xx client errors (bad input won't fix itself on retry).
//
// Formula: delay = baseMs * 2^attempt + random(0, baseMs)
//   - 2^attempt = exponential: each retry waits longer (200, 400, 800, 1600ms)
//   - random jitter = prevents thundering herd (many agents retrying at the same instant)
//
// Parameters:
//   fn: async function to call (the actual tool handler / API call)
//   attempts: max number of tries (default 4, so 1 initial + 3 retries)
//   baseMs: starting delay in milliseconds (default 200)
//
// Behavior:
//   - Call fn(). If it succeeds, return the result.
//   - If it throws, check if the error is retryable (isRetryable helper below).
//   - If not retryable OR we've exhausted all attempts, throw the error.
//   - Otherwise wait (exponential + jitter), then try again.
//
// TODO: implement withRetry<T>(fn, options?) -> Promise<T>

export async function withRetry<T>(
    fn: () => Promise<T>,
    { attempts = 4, baseMs = 200 } = {},
  ): Promise<T> {
    let lastErr: unknown;
    for (let i = 0; i < attempts; i++) {
      try {
        return await fn();
      } catch (err) {
        lastErr = err;
        if (!isRetryable(err) || i === attempts - 1) break;
        const delay = baseMs * 2 ** i + Math.random() * baseMs;
        await new Promise((r) => setTimeout(r, delay));
      }
    }
    throw lastErr;
  }



function isRetryable(error: unknown): boolean {
  const name = (error as { name?: string }).name;
  const code = (error as { code?: string }).code;
  const status = (error as { status?: number }).status;

  // Timeout or abort — the request may not have reached the server
  if (name === "TimeoutError" || name === "AbortError") return true;

  // Network-level failures — server was unreachable, connection dropped
  if (code === "ECONNRESET" || code === "ECONNREFUSED" || code === "ENOTFOUND") return true;

  // HTTP 429 — rate-limited, server is explicitly saying "slow down"
  if (status === 429) return true;

  // HTTP 5xx — server error, might recover on retry
  if (typeof status === "number" && status >= 500) return true;

  // Everything else (TypeError, 400, 401, 404…) — not retryable
  return false;
}