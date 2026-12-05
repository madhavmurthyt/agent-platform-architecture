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
  const status = (error as { status?: number }).status;

  // Check if the error is a timeout (no status code)
  if (typeof status !== "number"  ) {
    return true;
  }
  
  // Check if the error is a 429 (rate-limited)
  if (status === 429) {
    return true;
  }

  // Check if the error is a 5xx (server error)
  if (status >= 500 && status < 600) {
    return true;
  }

  // Otherwise, it's not retriable
  return false;
}