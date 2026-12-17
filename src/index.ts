import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { registerExitCodeTool } from "./tools/exitCode.js";
import { registerSystemInfoTool } from "./tools/systemInfo.js"; // NAYA
import { registerCheckUrlTool } from "./tools/checkUrl.js";
import { registerTailLogTool } from "./tools/tailLog.js";
import { registerDiskUsageTool } from "./tools/diskUsage.js";
import { registerTopProcessesTool } from "./tools/topProcesses.js";

/* ---------- server ---------- */
function buildServer(): McpServer {
  const server = new McpServer({ name: "server-doctor", version: "0.2.0" });

  registerExitCodeTool(server);
  registerSystemInfoTool(server);
  registerCheckUrlTool(server);
  registerTailLogTool(server);
  registerDiskUsageTool(server);
  registerTopProcessesTool(server);
  return server;
}

void serveStdio(buildServer);
console.error("server-doctor MCP server running on stdio");
