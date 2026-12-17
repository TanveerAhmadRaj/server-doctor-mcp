# 🩺 server-doctor-mcp

[![npm](https://img.shields.io/npm/v/server-doctor-mcp)](https://www.npmjs.com/package/server-doctor-mcp)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

<a href="https://glama.ai/mcp/servers/@TanveerAhmadRaj/server-doctor-mcp">
  <img width="380" height="200" src="https://glama.ai/mcp/servers/@TanveerAhmadRaj/server-doctor-mcp/badge" alt="server-doctor-mcp MCP server" />
</a>

An **MCP (Model Context Protocol) server** that gives AI assistants like Claude practical **server troubleshooting tools**.
Ask your AI *"my container exited with 137, why?"* or *"is my site up?"*, and it can call these tools to find out.

Built with TypeScript and the official MCP TypeScript SDK (v2).

![server-doctor explaining exit code 137](docs/demo.png)

## Ask your AI things like

- "My Docker container exited with code 137. Why?"
- "Is https://mysite.com up, and how fast is it?"
- "Which processes are using the most memory?"
- "Is the disk almost full?"
- "Show me the last 50 lines of app.log"

The AI picks the right tool and explains the result in plain words.

## Quick start

Requires **Node.js 20+**. No install needed:

```bash
npx -y server-doctor-mcp
```

Try the tools in the MCP Inspector:

```bash
npx @modelcontextprotocol/inspector npx -y server-doctor-mcp
```

## Connect to Claude Code

```bash
claude mcp add server-doctor -- npx -y server-doctor-mcp
```

Use a different logs folder for `tail_log`:

```bash
LOG_DIR=/var/log/myapp npx -y server-doctor-mcp
```

## Tools

| Tool | What it does |
|---|---|
| `explain_exit_code` | Explains Linux/Docker exit codes, including signals: `137 = 128 + 9 → SIGKILL (often OOM)` |
| `system_info` | Memory usage, CPU load average (1/5/15 min) and uptime |
| `check_url` | HTTP status, its meaning (e.g. 502 = backend not responding) and response time, with a 10 s timeout |
| `tail_log` | Last N lines of a log file, reading only the last 64 KB so huge logs stay cheap |
| `disk_usage` | Used / total / free disk space like `df -h`, with a warning when almost full |
| `top_processes` | Processes using the most memory (RSS) with their full command, read from `/proc` |

All tools are **read-only**: they never change anything on the server, and they are annotated with
`readOnlyHint: true` so MCP clients know they are safe to run.

## Security

- All six tools are read-only. Nothing is written, deleted or executed.
- `tail_log` can only read inside one folder (`LOG_DIR`, default `./logs`).
  Paths are resolved with `realpath`, so `../` and symlinks pointing outside
  the folder are refused.
- Log text is treated as untrusted input before it reaches the model:
  - secrets are masked: `Bearer` tokens, `password=` / `token=` / `api_key=`
    values, JWTs, and `ghp_` / `sk_live_` / `AKIA` style keys
  - ANSI escape sequences and other control characters are stripped
  - very long lines are capped
  - the output is wrapped in a block, with a random nonce, that marks it as
    data and not instructions, so a log line cannot break out of the block
    and pose as a command

Redaction is a safety net, not a guarantee: logs should not contain secrets
in the first place.

## How it works

The server talks **JSON-RPC over stdio**: the client starts it as a child process and sends messages on stdin, the server answers on stdout.
That's why all logging goes to **stderr** (`console.error`): stdout is reserved for the protocol.

```
src/
├── index.ts          creates the server and registers the tools
└── tools/            one file per tool
```

## Development

```bash
git clone git@github.com:TanveerAhmadRaj/server-doctor-mcp.git
cd server-doctor-mcp
npm install
npm test          # 14 Vitest tests
npm run inspect   # run from source in the MCP Inspector
npm run build     # compile TypeScript to dist/
```

The tests cover exit codes, HTTP status meanings and `tail_log`,
including **path traversal refusal** (`../package.json`, `/etc/passwd`) using a temporary logs folder.

## Roadmap

- Structured output (machine-readable results alongside the text)
- Docker tools: list containers and their exit codes
- `check_port` tool: is a service listening on a port?

## License

MIT © Tanveer Ahmad