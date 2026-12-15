import type { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { readdir, readFile } from "node:fs/promises";

type Proc = { pid: number; name: string; cmd: string; rssMB: number }; // NAYA: cmd

async function readProc(pid: number): Promise<Proc | null> {
  try {
    const text = await readFile(`/proc/${pid}/status`, "utf8");
    const name = text.match(/^Name:\s+(.+)$/m)?.[1];
    const rss = text.match(/^VmRSS:\s+(\d+)/m)?.[1];
    if (!name || !rss) return null;

    // NAYA: poori command (argv), \0 se alag hoti hai
    const raw = await readFile(`/proc/${pid}/cmdline`, "utf8");
    const parts = raw.split("\0").filter(Boolean);
    if (parts.length > 0) parts[0] = parts[0].split("/").pop() ?? parts[0]; // poora raasta → sirf "node"
    const cmd = parts.join(" ").slice(0, 80) || name;

    return { pid, name, cmd, rssMB: Number(rss) / 1024 }; // NAYA: cmd
  } catch {
    return null;
  }
}

export async function topProcesses(limit: number): Promise<string> {
  const pids = (await readdir("/proc"))
    .filter((n) => /^\d+$/.test(n))
    .map(Number);
  const procs = (await Promise.all(pids.map(readProc))).filter(
    (p): p is Proc => p !== null,
  );
  procs.sort((a, b) => b.rssMB - a.rssMB);
  return procs
    .slice(0, limit)
    .map((p) => `PID ${p.pid}  ${p.rssMB.toFixed(1)} MB  ${p.cmd}`) // NAYA: ye wali .map
    .join("\n");
}

export function registerTopProcessesTool(server: McpServer): void {
  server.registerTool(
    "top_processes",
    {
      description:
        "List the processes using the most memory (RSS) with their full command, like top or ps sorted by memory",
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
      },
      inputSchema: z.object({
        limit: z
          .number()
          .int()
          .min(1)
          .max(50)
          .default(10)
          .describe("How many processes, 1-50"),
      }),
    },
    async ({ limit }) => ({
      content: [{ type: "text", text: await topProcesses(limit) }],
    }),
  );
}
