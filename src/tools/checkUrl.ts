import type { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";

export function statusMeaning(status: number): string {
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

export async function checkUrl(url: string): Promise<string> {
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

export function registerCheckUrlTool(server: McpServer): void {
  server.registerTool(
    "check_url",
    {
      description:
        "Check if a website or API endpoint is up: returns the HTTP status code, its meaning and the response time",
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
      },
      inputSchema: z.object({
        url: z.url().describe("Full URL, e.g. https://example.com"),
      }),
    },
    async ({ url }) => ({
      content: [{ type: "text", text: await checkUrl(url) }],
    }),
  );
}
