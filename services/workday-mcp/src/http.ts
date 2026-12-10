import Fastify from "fastify";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { buildServer } from "./server.js";

const app = Fastify({ logger: true });

app.post("/mcp", async (req, reply) => {
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });
  await buildServer().connect(transport);
  await reply.hijack();
  await transport.handleRequest(req.raw, reply.raw, req.body);
});

await app.listen({ port: 7101, host: "0.0.0.0" });
console.log("workday-mcp listening on http://localhost:7101/mcp");
