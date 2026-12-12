import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";
import { open, realpath } from "node:fs/promises";
import path from "node:path";
import { registerExitCodeTool } from "./tools/exitCode.js";
import { registerSystemInfoTool } from "./tools/systemInfo.js"; // NAYA

/* ---------- check_url ---------- */
function statusMeaning(status: number): string {
  if (status >= 200 && status < 300) return "OK, the site is working";
  if (status >= 300 && status < 400) return "redirect";
  if (status === 401) return "not authenticated (login needed)";
  if (status === 403) return "forbidden (no permission)";
  if (status === 404) return "not found";
  if (status === 429) return "too many requests (rate limited)";
  if (status === 500) return "application error: check the app logs";
  if (status === 502)
    return "bad gateway: the backend (PHP-FPM / Node / container) is not responding";
  if (status === 503)
    return "service unavailable: overloaded or in maintenance";
  if (status === 504) return "gateway timeout: the backend is too slow";
  if (status >= 400 && status < 500) return "client error";
  return "server error";
}

async function checkUrl(url: string): Promise<string> {
  const start = Date.now();
  try {
    const res = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
    const ms = Date.now() - start;
    return `${url} → HTTP ${res.status} (${statusMeaning(res.status)}) in ${ms} ms`;
  } catch (err) {
    const ms = Date.now() - start;
    const reason = err instanceof Error ? err.message : String(err);
    return `${url} → no response after ${ms} ms: ${reason} (DNS, network, firewall or timeout problem)`;
  }
}

/* ---------- tail_log ---------- */
const LOG_DIR = process.env.LOG_DIR ?? "logs";

async function tailLog(file: string, lines: number): Promise<string> {
  let handle;
  try {
    const base = await realpath(LOG_DIR);
    const full = await realpath(path.resolve(base, file));

    if (!full.startsWith(base + path.sep)) {
      return `Refused: only files inside ${base} can be read.`;
    }

    handle = await open(full, "r");
    const { size } = await handle.stat();
    const chunk = Math.min(size, 64 * 1024);
    const buf = Buffer.alloc(chunk);
    await handle.read(buf, 0, chunk, size - chunk);

    const all = buf.toString("utf8").split("\n");
    if (all[all.length - 1] === "") all.pop();
    return all.slice(-lines).join("\n") || "(file is empty)";
  } catch (err) {
    return `Could not read ${file}: ${err instanceof Error ? err.message : String(err)}`;
  } finally {
    await handle?.close();
  }
}

/* ---------- server ---------- */
function buildServer(): McpServer {
  const server = new McpServer({ name: "server-doctor", version: "0.1.0" });

  registerExitCodeTool(server);
  registerSystemInfoTool(server); // NAYA

  server.registerTool(
    "check_url",
    {
      description:
        "Check if a website or API endpoint is up: returns the HTTP status code, its meaning and the response time",
      inputSchema: z.object({
        url: z.url().describe("Full URL, e.g. https://example.com"),
      }),
    },
    async ({ url }) => ({
      content: [{ type: "text", text: await checkUrl(url) }],
    }),
  );

  server.registerTool(
    "tail_log",
    {
      description:
        "Show the last lines of a log file from the allowed logs folder, e.g. app.log",
      inputSchema: z.object({
        file: z
          .string()
          .describe("Log file name inside the logs folder, e.g. app.log"),
        lines: z
          .number()
          .int()
          .min(1)
          .max(200)
          .default(20)
          .describe("How many lines, 1-200"),
      }),
    },
    async ({ file, lines }) => ({
      content: [{ type: "text", text: await tailLog(file, lines) }],
    }),
  );

  return server;
}

void serveStdio(buildServer);
console.error("server-doctor MCP server running on stdio");
