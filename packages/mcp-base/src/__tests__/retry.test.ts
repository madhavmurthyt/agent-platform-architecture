import { describe, test, expect, assert } from "vitest";
import { withRetry } from "../retry.js";

describe("withRetry", () => {
  test("returns result on first success", async () => {
    const result = await withRetry(async () => "ok");
    // TODO: assert result equals "ok"
    expect(result).toBe("ok");
  });

  test("retries on 503 and eventually succeeds", async () => {
    let calls = 0;
    const result = await withRetry(
      async () => {
        calls++;
        if (calls < 3) throw { status: 503, message: "Service Unavailable" };
        return "recovered";
      },
      { baseMs: 10 },
    );
    // TODO: assert result equals "recovered"
    // TODO: assert calls equals 3
    expect(result).toBe("recovered");
    expect(calls).toBe(3);
  });

  test("retries on 429 rate limit", async () => {
    let calls = 0;
    const result = await withRetry(
      async () => {
        calls++;
        if (calls < 2) throw { status: 429, message: "Rate limited" };
        return "ok";
      },
      { baseMs: 10 },
    );
    // TODO: assert result equals "ok"
    // TODO: assert calls equals 2
    expect(result).toBe("ok");
    expect(calls).toBe(2);
  });

  test("does NOT retry on 400 bad request", async () => {
    let calls = 0;
    await expect(
      withRetry(
        async () => {
          calls++;
          throw { status: 400, message: "Bad Request" };
        },
        { baseMs: 10 },
      ),
    ).rejects.toMatchObject({ status: 400 });
    // TODO: assert calls equals 1 (no retries)
    expect(calls).toBe(1);
  });

  test("does NOT retry a TypeError (code bug)", async () => {
    let calls = 0;
    await expect(
      withRetry(
        async () => {
          calls++;
          throw new TypeError("Cannot read properties of undefined");
        },
        { baseMs: 10 },
      ),
    ).rejects.toBeInstanceOf(TypeError);
    // TODO: assert calls equals 1 (no retries)
    expect(calls).toBe(1);
  });

  test("gives up after all attempts exhausted", async () => {
    let calls = 0;
    await expect(
      withRetry(
        async () => {
          calls++;
          throw { status: 503, message: "Still down" };
        },
        { attempts: 3, baseMs: 10 },
      ),
    ).rejects.toMatchObject({ status: 503 });
    // TODO: assert calls equals 3 (tried 3 times then gave up)
    expect(calls).toBe(3);
  });
});
