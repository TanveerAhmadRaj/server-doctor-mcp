import type { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { statfs } from "node:fs/promises";

export async function diskUsage(target: string): Promise<string> {
  try {
    const s = await statfs(target);
    const GB = 1024 ** 3;
    const total = (s.blocks * s.bsize) / GB;
    const used = ((s.blocks - s.bfree) * s.bsize) / GB; // asli istemaal
    const free = (s.bavail * s.bsize) / GB; // jo aap use kar sakte ho
    const pct = (used / (used + free)) * 100; // df ka tareeqa
    const warning = pct >= 90 ? " ⚠️ almost full!" : "";
    return `Disk at ${target}: ${used.toFixed(1)} GB used of ${total.toFixed(1)} GB (${pct.toFixed(0)}%), ${free.toFixed(1)} GB free${warning}`;
  } catch (err) {
    return `Could not check ${target}: ${err instanceof Error ? err.message : String(err)}`;
  }
}

export function registerDiskUsageTool(server: McpServer): void {
  server.registerTool(
    "disk_usage",
    {
      description:
        "Check disk space for a path (like df -h): used, total, free and percentage, with a warning when almost full",
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
      },
      inputSchema: z.object({
        path: z
          .string()
          .default("/")
          .describe("Path on the disk to check, e.g. / or /var/log"),
      }),
    },
    async ({ path }) => ({
      content: [{ type: "text", text: await diskUsage(path) }],
    }),
  );
}
