import { describe, test, expect } from "vitest";
import { defineTool } from "../define-tool.js";

describe("defineTool", () => {
  test("success path returns handler result", async () => {
    const wrapped = defineTool("test_tool", async (args: { tenantId: string }) => ({
      content: [{ type: "text", text: "hello" }],
    }));
    const result = await wrapped({ tenantId: "tnt_acme" });
    // TODO: assert result.content[0].text equals "hello"
    // TODO: assert result does NOT have isError property
  });

  test("error path returns isError with message", async () => {
    const wrapped = defineTool("failing_tool", async () => {
      throw new Error("Workday is down");
    });
    const result = await wrapped({ tenantId: "tnt_acme" });
    // TODO: assert result.isError is true
    // TODO: assert result.content[0].text contains "Workday is down"
  });

  test("retries transient errors before giving up", async () => {
    let calls = 0;
    const wrapped = defineTool("flaky_tool", async (args: { tenantId: string }) => {
      calls++;
      if (calls < 3) throw { status: 503, message: "Service Unavailable" };
      return { content: [{ type: "text", text: "recovered" }] };
    });
    const result = await wrapped({ tenantId: "tnt_acme" });
    // TODO: assert result.content[0].text equals "recovered"
    // TODO: assert calls equals 3
  });
});
