import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";
import os from "node:os";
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

function systemInfo(): string {
  const GB = 1024 ** 3;
  const total = os.totalmem() / GB;
  const free = os.freemem() / GB;
  const usedPct = ((total - free) / total) * 100;
  const [load1, load5, load15] = os.loadavg();
  const cores = os.cpus().length;
  const hours = os.uptime() / 3600;

  return [
    `Memory: ${(total - free).toFixed(1)} GB used of ${total.toFixed(1)} GB (${usedPct.toFixed(0)}%)`,
    `CPU load (1/5/15 min): ${load1.toFixed(2)} / ${load5.toFixed(2)} / ${load15.toFixed(2)} on ${cores} cores`,
    `Uptime: ${hours.toFixed(1)} hours`,
  ].join("\n");
}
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
      redirect: "manual", // redirect khud follow mat karo, dikhao
      signal: AbortSignal.timeout(10_000), // 10 second se zyada intezaar nahi
    });
    const ms = Date.now() - start;
    return `${url} → HTTP ${res.status} (${statusMeaning(res.status)}) in ${ms} ms`;
  } catch (err) {
    const ms = Date.now() - start;
    const reason = err instanceof Error ? err.message : String(err);
    return `${url} → no response after ${ms} ms: ${reason} (DNS, network, firewall or timeout problem)`;
  }
}

function buildServer(): McpServer {
  const server = new McpServer({ name: "server-doctor", version: "0.1.0" });

  ((server.registerTool(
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
  ),
  server.registerTool(
    "system_info",
    {
      description:
        "Get the current memory usage, CPU load and uptime of the server",
    },
    async () => ({
      content: [{ type: "text", text: systemInfo() }],
    }),
  )),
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
    ));

  return server;
}

void serveStdio(buildServer);
console.error("server-doctor MCP server running on stdio");
