import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";

// Signals numbers

const SIGNALS: Record<number, string> = {
  2: "SIGINT: interrupted (Ctrl +C)",
  9: "SIGKILL: force-killed, often by OOM killer (out of memory)",
  11: "SIGSEGV: segmentation fault (invalid memory access)",
  15: "SIGTERM: asked to stop gracefully (eg. docker stop)",
};

function explainExitCode(code: number): string {
  if (code === 0) return "Exit code 0: success.";
  if (code === 127) return "Exit code 127: command not found.";
  if (code > 128) {
    const signal = code - 128;
    const meaning = SIGNALS[signal] ?? `signal ${signal}`;
    return `Exit code ${code} = 128 + ${signal}: killed by ${meaning}.`;
  }
  return `Exit code ${code}: the program exited with an error (meaning depends on the program).`;
}

function buildServer(): McpServer {
  const server = new McpServer({ name: "server-doctor", version: "0.1.0" });

  server.registerTool(
    "explain_exit_code",
    {
      description:
        "Explain what a Linux/Docker process exit code means, e.g. 137 or 139",
      inputSchema: z.object({
        code: z.number().int().min(0).max(255).describe("The exit code, 0-255"),
      }),
    },
    async ({ code }) => ({
      content: [{ type: "text", text: explainExitCode(code) }],
    }),
  );

  return server;
}

void serveStdio(buildServer);
console.error("server-doctor MCP server running on stdio");
