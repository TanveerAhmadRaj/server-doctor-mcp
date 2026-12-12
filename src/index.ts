import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";
import { open, realpath } from "node:fs/promises";
import path from "node:path";
import { registerExitCodeTool } from "./tools/exitCode.js";
import { registerSystemInfoTool } from "./tools/systemInfo.js"; // NAYA
import { registerCheckUrlTool } from "./tools/checkUrl.js";
import { registerTailLogTool } from "./tools/tailLog.js";

/* ---------- server ---------- */
function buildServer(): McpServer {
  const server = new McpServer({ name: "server-doctor", version: "0.1.0" });

  registerExitCodeTool(server);
  registerSystemInfoTool(server);
  registerCheckUrlTool(server);
  registerTailLogTool(server);
  return server;
}

void serveStdio(buildServer);
console.error("server-doctor MCP server running on stdio");
