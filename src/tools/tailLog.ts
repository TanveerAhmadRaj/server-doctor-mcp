import type { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { open, realpath } from "node:fs/promises";
import path from "node:path";
import {
  capLineLength,
  redactSecrets,
  stripControlChars,
  wrapUntrusted,
} from "../redact.js";

const LOG_DIR = process.env.LOG_DIR ?? "logs";

/** Control chars out, secrets masked, long lines capped — in that order. */
function makeSafe(text: string): string {
  return capLineLength(redactSecrets(stripControlChars(text)));
}

export async function tailLog(
  file: string,
  lines: number,
  baseDir: string = LOG_DIR,
): Promise<string> {
  let handle;
  try {
    const base = await realpath(baseDir);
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

    const tail = all.slice(-lines).join("\n");
    return tail ? makeSafe(tail) : "(file is empty)";
  } catch (err) {
    // `file` comes from the caller, so clean this message too.
    return makeSafe(
      `Could not read ${file}: ${err instanceof Error ? err.message : String(err)}`,
    );
  } finally {
    await handle?.close();
  }
}

export function registerTailLogTool(server: McpServer): void {
  server.registerTool(
    "tail_log",
    {
      description:
        "Show the last lines of a log file from the allowed logs folder, e.g. app.log",
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
      },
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
      content: [
        { type: "text", text: wrapUntrusted(await tailLog(file, lines)) },
      ],
    }),
  );
}
