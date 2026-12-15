import type { McpServer } from "@modelcontextprotocol/server";
import os from "node:os";

export function systemInfo(): string {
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

export function registerSystemInfoTool(server: McpServer): void {
  server.registerTool(
    "system_info",
    {
      description:
        "Get the current memory usage, CPU load and uptime of the server",
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
      },
    },

    async () => ({
      content: [{ type: "text", text: systemInfo() }],
    }),
  );
}
