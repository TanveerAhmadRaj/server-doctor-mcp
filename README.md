# 🩺 server-doctor-mcp

An **MCP (Model Context Protocol) server** that gives AI assistants like Claude practical **server troubleshooting tools**.
Ask your AI *"my container exited with 137, why?"* or *"is my site up?"*, and it can call these tools to find out.

Built with TypeScript and the official MCP TypeScript SDK (v2).

## Tools

| Tool | What it does |
|---|---|
| `explain_exit_code` | Explains Linux/Docker exit codes, including signals: `137 = 128 + 9 → SIGKILL (often OOM)` |
| `system_info` | Memory usage, CPU load average (1/5/15 min) and uptime |
| `check_url` | HTTP status, its meaning (e.g. 502 = backend not responding) and response time, with a 10 s timeout |
| `tail_log` | Last N lines of a log file, reading only the last 64 KB so huge logs stay cheap |

## Security

`tail_log` can only read files inside the allowed logs folder (`LOG_DIR`, default `./logs`).
Paths are resolved with `realpath`, so `../.env`, absolute paths like `/etc/passwd` and symlinks that point outside are **refused** (path traversal protection).
Inputs are validated with Zod before any handler runs.

## Getting started

Requires **Node.js 20+**.

```bash
git clone git@github.com:TanveerAhmadRaj/server-doctor-mcp.git
cd server-doctor-mcp
npm install
npm run inspect      # test the tools in the MCP Inspector
```

Use a different logs folder:

```bash
LOG_DIR=/var/log/myapp npm start
```

## Connect to Claude Code

```bash
claude mcp add server-doctor -- npx tsx /full/path/to/server-doctor-mcp/src/index.ts
```

## How it works

The server talks **JSON-RPC over stdio**: the client starts it as a child process and sends messages on stdin, the server answers on stdout.
That's why all logging goes to **stderr** (`console.error`): stdout is reserved for the protocol.

## Roadmap

- `disk_usage` tool (like `df -h`)
- `top_processes` tool (by memory / CPU)
- Docker tools: list containers and their exit codes
