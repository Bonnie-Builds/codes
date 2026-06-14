#!/usr/bin/env node
import { resolve } from "node:path";
import { bonnieLogin } from "./auth/login.js";
import { loadToken, deleteToken } from "./auth/index.js";
import { bootstrap, isBootstrapped } from "./bootstrap/index.js";
import { createAcpStdioTransport } from "./acp/transport.js";
import { buildSafeHarnessError, notLoggedInMessage } from "./safe-error/index.js";
import { startLocalMemory } from "./commands/memory/start-local.js";
import { stopLocalMemory } from "./commands/memory/stop-local.js";
import { configureMemoryEndpoint } from "./commands/memory/configure.js";
import { runMemoryIndexCommand } from "./commands/memory/index.js";
import { startMcpServer } from "./commands/mcp-server.js";
import { setupOpencode, setupPaseo, setupVscode } from "./commands/setup/index.js";
import { printRepoConnectHandoff } from "./commands/repo-connect.js";
function invocationCwd() {
    return resolve(process.env["INIT_CWD"] ?? process.cwd());
}
function resolveFromInvocationCwd(pathValue) {
    return resolve(invocationCwd(), pathValue);
}
function parseArgs() {
    const args = process.argv.slice(2);
    if (args.length === 0) {
        return { subcommand: { kind: "bootstrap" } };
    }
    const first = args[0];
    if (first === undefined) {
        return { subcommand: { kind: "bootstrap" } };
    }
    if (first === "--help" || first === "-h") {
        return { subcommand: { kind: "help" } };
    }
    if (first === "--version" || first === "-v") {
        return { subcommand: { kind: "version" } };
    }
    if (first === "login") {
        let appUrl = "http://localhost:1420";
        if (args.includes("--prod")) {
            appUrl = "https://app.bonniebuilds.com";
        }
        const localIndex = args.indexOf("--local");
        if (localIndex !== -1) {
            const port = args[localIndex + 1] ?? "1420";
            appUrl = `http://localhost:${port}`;
        }
        let token;
        const tokenIndex = args.indexOf("--token");
        if (tokenIndex !== -1) {
            const value = args[tokenIndex + 1];
            if (value !== undefined && !value.startsWith("-")) {
                token = value;
            }
            else {
                process.stderr.write("Error: --token requires a token value\n");
                process.exit(1);
            }
        }
        return { subcommand: { kind: "login", appUrl, token } };
    }
    if (first === "logout") {
        return { subcommand: { kind: "logout" } };
    }
    if (first === "init") {
        let worktreeRoot = invocationCwd();
        for (let i = 1; i < args.length; i++) {
            const arg = args[i];
            if (arg === "--repo" || arg === "--worktree" || arg === "-w") {
                const value = args[i + 1];
                if (value !== undefined && !value.startsWith("-")) {
                    worktreeRoot = resolveFromInvocationCwd(value);
                    i++;
                }
                else {
                    process.stderr.write(`Error: ${arg} requires a path argument\n`);
                    process.exit(1);
                }
            }
            else if (arg === "--help" || arg === "-h") {
                printInitHelp();
                process.exit(0);
            }
            else {
                process.stderr.write(`Error: Unknown init option: ${arg}\n`);
                process.exit(1);
            }
        }
        return { subcommand: { kind: "init", worktreeRoot } };
    }
    if (first === "repo" || first === "github") {
        const action = args[1];
        if (action === "--help" || action === "-h" || action === undefined) {
            printRepoHelp(first);
            process.exit(action === undefined ? 1 : 0);
        }
        if (action !== "connect") {
            process.stderr.write(`Error: Unknown ${first} subcommand: ${action}\n`);
            printRepoHelp(first);
            process.exit(1);
        }
        let repoHint;
        for (let i = 2; i < args.length; i++) {
            const arg = args[i];
            if (arg === "--repo") {
                const value = args[i + 1];
                if (value !== undefined && !value.startsWith("-")) {
                    repoHint = value;
                    i++;
                }
                else {
                    process.stderr.write("Error: --repo requires a repo argument\n");
                    process.exit(1);
                }
            }
            else if (arg === "--help" || arg === "-h") {
                printRepoHelp(first);
                process.exit(0);
            }
            else {
                process.stderr.write(`Error: Unknown ${first} connect option: ${arg}\n`);
                process.exit(1);
            }
        }
        return { subcommand: { kind: "repo-connect", repoHint } };
    }
    if (first === "index") {
        let repoId;
        let branch;
        let ref;
        const scopes = [];
        let force = false;
        for (let i = 1; i < args.length; i++) {
            const arg = args[i];
            if (arg === "--repo") {
                const value = args[i + 1];
                if (value !== undefined && !value.startsWith("-")) {
                    repoId = value;
                    i++;
                }
                else {
                    process.stderr.write("Error: --repo requires a repo id argument\n");
                    process.exit(1);
                }
            }
            else if (arg === "--branch") {
                const value = args[i + 1];
                if (value !== undefined && !value.startsWith("-")) {
                    branch = value;
                    i++;
                }
                else {
                    process.stderr.write("Error: --branch requires a branch argument\n");
                    process.exit(1);
                }
            }
            else if (arg === "--ref") {
                const value = args[i + 1];
                if (value !== undefined && !value.startsWith("-")) {
                    ref = value;
                    i++;
                }
                else {
                    process.stderr.write("Error: --ref requires a ref argument\n");
                    process.exit(1);
                }
            }
            else if (arg === "--scope") {
                const value = args[i + 1];
                if (value !== undefined && !value.startsWith("-")) {
                    scopes.push(value);
                    i++;
                }
                else {
                    process.stderr.write("Error: --scope requires a scope argument\n");
                    process.exit(1);
                }
            }
            else if (arg === "--force") {
                force = true;
            }
            else if (arg === "--help" || arg === "-h") {
                printIndexHelp();
                process.exit(0);
            }
            else {
                process.stderr.write(`Error: Unknown index option: ${arg}\n`);
                process.exit(1);
            }
        }
        return { subcommand: { kind: "index", repoId, branch, ref, scopes, force } };
    }
    if (first === "acp") {
        let worktreeRoot = invocationCwd();
        for (let i = 1; i < args.length; i++) {
            const arg = args[i];
            if (arg === "--worktree" || arg === "-w") {
                const value = args[i + 1];
                if (value !== undefined && !value.startsWith("-")) {
                    worktreeRoot = resolveFromInvocationCwd(value);
                    i++;
                }
                else {
                    process.stderr.write("Error: --worktree requires a path argument\n");
                    process.exit(1);
                }
            }
            else if (arg === "--help" || arg === "-h") {
                printHelp();
                process.exit(0);
            }
        }
        return { subcommand: { kind: "acp", worktreeRoot } };
    }
    if (first === "agent") {
        const agentId = args[1];
        if (agentId === undefined) {
            process.stderr.write("Error: bonnie agent requires an agent ID.\n");
            process.exit(1);
        }
        return { subcommand: { kind: "agent", agentId } };
    }
    if (first === "mcp") {
        return { subcommand: { kind: "mcp", worktreeRoot: invocationCwd() } };
    }
    if (first === "setup") {
        const client = args[1];
        if (client !== undefined && (client === "--help" || client === "-h")) {
            printSetupHelp();
            process.exit(0);
        }
        return { subcommand: { kind: "setup", client } };
    }
    if (first === "memory") {
        const sub = args[1];
        if (sub === undefined || sub === "--help" || sub === "-h") {
            printMemoryHelp();
            process.exit(0);
        }
        if (sub === "start-local") {
            let port;
            let authStrategy;
            for (let i = 2; i < args.length; i++) {
                const arg = args[i];
                if (arg === "--port") {
                    const value = args[i + 1];
                    if (value !== undefined && !value.startsWith("-")) {
                        port = parseInt(value, 10);
                        i++;
                    }
                }
                else if (arg === "--auth" || arg === "--auth-strategy") {
                    const value = args[i + 1];
                    if (value !== undefined && !value.startsWith("-")) {
                        authStrategy = value;
                        i++;
                    }
                }
            }
            return { subcommand: { kind: "memory", memorySubcommand: "start-local", port, authStrategy } };
        }
        if (sub === "configure") {
            let endpointUrl;
            let mode;
            for (let i = 2; i < args.length; i++) {
                const arg = args[i];
                if (arg === "--endpoint") {
                    const value = args[i + 1];
                    if (value !== undefined && !value.startsWith("-")) {
                        endpointUrl = value;
                        i++;
                    }
                    else {
                        process.stderr.write("Error: --endpoint requires a URL\n");
                        process.exit(1);
                    }
                }
                else if (arg === "--mode") {
                    const value = args[i + 1];
                    if (value === "cloud" || value === "self_hosted" || value === "local") {
                        mode = value;
                        i++;
                    }
                    else {
                        process.stderr.write("Error: --mode must be one of: cloud, self_hosted, local\n");
                        process.exit(1);
                    }
                }
                else if (arg === "--help" || arg === "-h") {
                    printMemoryHelp();
                    process.exit(0);
                }
                else {
                    process.stderr.write(`Error: Unknown memory configure option: ${arg}\n`);
                    process.exit(1);
                }
            }
            if (endpointUrl === undefined) {
                process.stderr.write("Error: bonnie memory configure requires --endpoint <url>\n");
                process.exit(1);
            }
            return { subcommand: { kind: "memory", memorySubcommand: "configure", endpointUrl, mode } };
        }
        if (sub === "stop-local") {
            return { subcommand: { kind: "memory", memorySubcommand: "stop-local" } };
        }
        process.stderr.write(`Error: Unknown memory subcommand: ${sub}\n` +
            "Usage: bonnie memory <configure|start-local|stop-local>\n");
        process.exit(1);
    }
    process.stderr.write(`Error: Unknown subcommand: ${first}\nUse --help for usage.\n`);
    process.exit(1);
}
function printHelp() {
    process.stdout.write(`bonnie — Bonnie Codes

Usage:
  bonnie                        Bootstrap repo (if needed) and start interactive session
  bonnie init [--repo <path>]    Bootstrap repo explicitly
  bonnie login                  Sign in to Bonnie Codes
  bonnie login --token <token>  Save a CLI auth token non-interactively
  bonnie logout                 Sign out and delete local token
  bonnie repo connect           Show GitHub App install/connect handoff
  bonnie github connect         Show GitHub App install/connect handoff
  bonnie index                  Start a cloud memory index job
  bonnie acp [--worktree <path>]  Start ACP JSON-RPC provider over stdio
  bonnie mcp                    Start MCP JSON-RPC server over stdio
  bonnie setup                  Configure client adapters for Bonnie Codes
  bonnie setup opencode         Configure OpenCode MCP server and agents
  bonnie setup paseo            Configure Paseo ACP provider
  bonnie setup vscode           Configure VS Code MCP server
  bonnie agent <id>             Launch a specific agent directly (future)
  bonnie memory                 Manage local self-hosted memory service
  bonnie memory configure       Save the memory endpoint to ~/.bonnie/config.json
  bonnie memory start-local     Start local memory server
  bonnie memory stop-local      Stop local memory server
  bonnie --help, -h             Show this help message
  bonnie --version, -v          Show version

Options:
  --worktree, -w <path>    Working directory (defaults to current directory)
  --repo <path|repo-id>    Repo path for init, or repo id/hint for connect/index
  --branch <branch>        Branch for index
  --ref <ref>              Ref for index
  --scope <scope>          Index scope; may be repeated
  --force                  Request force re-index
  --token <token>          Auth token for non-interactive login
  --prod                   Use production Bonnie server
  --local <port>           Use local dev server on given port

First run:
  Run 'bonnie init' or bare 'bonnie'. Bonnie creates a .bonnie/ directory with a
  native manifest containing built-in agents (design, debug, phase-executor,
  plan, build). Cloud memory remains the default; local/self-hosted memory is explicit.

Authentication:
  Run 'bonnie login' to authenticate with your Bonnie account.
  Your token is stored in ~/.bonnie/config.json and never in the repo.
  Run 'bonnie logout' to revoke the token server-side and delete it locally.

ACP Mode:
  'bonnie acp' starts a line-delimited JSON-RPC 2.0 server over stdio
  for ACP-compatible clients.

MCP Mode:
  'bonnie mcp' starts a JSON-RPC 2.0 server over stdio implementing the
  Model Context Protocol. Exposes Bonnie's tools (file, shell, memory)
  as MCP tool definitions for clients like OpenCode and VS Code.

Setup:
  Setup commands require authentication and fail closed when no token is present.
  'bonnie setup opencode' configures Bonnie as an MCP server and visible agents for OpenCode.
  'bonnie setup paseo' configures Bonnie as an ACP provider for Paseo.
  'bonnie setup vscode' configures Bonnie as an MCP server for VS Code.

Memory Service:
  'bonnie memory start-local' starts a self-hosted Bonnie Memory Service
  on your local machine. Defaults: port 7391, loopback auth.
  'bonnie memory configure --endpoint <url>' persists the Memory API endpoint;
  env var BONNIE_MEMORY_ENDPOINT still wins for one-off overrides.
  'bonnie memory stop-local' stops the running memory server.

Built-in agents:
  design          Intake interviews, technical design authoring, design-to-plan
  debug           Cloud-memory-backed debugging with Bonnie Codes project context
  phase-executor  Multi-phase implementation plan execution
  plan            Read/write planning and architecture analysis
  build           Implementation, testing, and refactoring
`);
}
function printInitHelp() {
    process.stdout.write(`bonnie init — Bootstrap Bonnie Codes project config

Usage:
  bonnie init [--repo <path>]

Options:
  --repo <path>       Repo/worktree path to initialize (default: current directory)
  --worktree, -w      Alias for --repo
`);
}
function printRepoHelp(command) {
    process.stdout.write(`bonnie ${command} — GitHub App connection handoff

Usage:
  bonnie ${command} connect [--repo <owner/name>]

This command prints the approved read-only GitHub App install URL. It does not
create GitHub permissions or fake a connection record.
`);
}
function printIndexHelp() {
    process.stdout.write(`bonnie index — Start a cloud memory index job

Usage:
  bonnie index [--repo <repo-id>] [--branch <branch>] [--ref <ref>] [--scope <scope>] [--force]

If --repo is omitted, Bonnie uses .bonnie/project.json projectId as repo context.
The command calls the real Memory API POST /v1/index and does not simulate success.
`);
}
function printSetupHelp() {
    process.stdout.write(`bonnie setup — Configure client adapters for Bonnie Codes

Usage:
  bonnie setup                     List available clients
  bonnie setup opencode            Configure OpenCode MCP server and agents
  bonnie setup paseo               Configure Paseo ACP provider
  bonnie setup vscode              Configure VS Code MCP server

Authentication:
  Run 'bonnie login' before setup. Setup writes client config only after auth.
`);
}
function printMemoryHelp() {
    process.stdout.write(`bonnie memory — Manage local self-hosted memory service

Usage:
  bonnie memory configure --endpoint <url> [--mode cloud|self_hosted|local]
  bonnie memory start-local [--port <port>] [--auth-strategy <strategy>]
  bonnie memory stop-local

Options:
  --endpoint <url>              Memory API endpoint to persist
  --mode <mode>                 Memory mode: cloud, self_hosted, local
  --port <port>                Port to listen on (default: 7391)
  --auth-strategy <strategy>   Auth strategy: loopback, static-token, none (default: loopback)

Subcommands:
  configure     Save a memory endpoint for future Bonnie processes
  start-local   Start the local memory server
  stop-local    Stop the running memory server
`);
}
async function requireAuth() {
    const token = await loadToken();
    if (token === null) {
        process.stderr.write(`${notLoggedInMessage()}\n`);
        process.exit(77);
    }
}
async function runBootstrap(worktreeRoot) {
    if (!isBootstrapped(worktreeRoot)) {
        process.stderr.write("First run detected — bootstrapping Bonnie...\n");
        try {
            const receipt = await bootstrap(worktreeRoot);
            if (receipt.warnings.length > 0) {
                for (const w of receipt.warnings) {
                    process.stderr.write(`  ⚠ ${w}\n`);
                }
            }
            process.stderr.write(`✓ Bonnie initialized (${receipt.agentCount} agents)\n`);
        }
        catch (err) {
            const message = err instanceof Error ? err.message : "Bootstrap failed.";
            process.stderr.write(`Bootstrap failed: ${message}\n`);
            process.exit(1);
        }
    }
    else {
        process.stderr.write("Bonnie project config already exists.\n");
    }
}
async function main() {
    const { subcommand } = parseArgs();
    switch (subcommand.kind) {
        case "help": {
            printHelp();
            return;
        }
        case "version": {
            process.stdout.write("Bonnie Codes v0.1.0\n");
            return;
        }
        case "login": {
            try {
                await bonnieLogin({
                    appUrl: subcommand.appUrl,
                    token: subcommand.token,
                });
            }
            catch (err) {
                const message = err instanceof Error ? err.message : "Login failed.";
                process.stderr.write(`Login failed: ${message}\n`);
                process.exit(1);
            }
            return;
        }
        case "logout": {
            try {
                const token = await loadToken();
                if (token !== null) {
                    const apiUrl = process.env["BONNIE_CODES_API_URL"];
                    if (apiUrl !== undefined && apiUrl.trim().length > 0) {
                        const revokeUrl = `${apiUrl.replace(/\/+$/, "")}/auth/revoke`;
                        try {
                            const response = await fetch(revokeUrl, {
                                method: "POST",
                                headers: {
                                    Authorization: `Bearer ${token}`,
                                    "Content-Type": "application/json",
                                },
                            });
                            if (!response.ok) {
                                process.stderr.write(`Server token revocation returned status ${response.status}. Your token may remain valid until it expires.\n`);
                            }
                        }
                        catch {
                            process.stderr.write("Server token revocation failed. Your token may remain valid until it expires. Local token deleted.\n");
                        }
                    }
                    else {
                        process.stderr.write("Warning: BONNIE_CODES_API_URL is not configured. Skipping server-side token revocation.\n");
                    }
                }
                await deleteToken();
                process.stderr.write("Logged out. Token deleted.\n");
            }
            catch (err) {
                const message = err instanceof Error ? err.message : "Logout failed.";
                process.stderr.write(`Logout failed: ${message}\n`);
                process.exit(1);
            }
            return;
        }
        case "init": {
            await requireAuth();
            await runBootstrap(subcommand.worktreeRoot);
            process.stderr.write("Bonnie is ready.\n");
            return;
        }
        case "repo-connect": {
            await requireAuth();
            printRepoConnectHandoff({ repoHint: subcommand.repoHint });
            return;
        }
        case "index": {
            await requireAuth();
            await runMemoryIndexCommand({
                repoId: subcommand.repoId,
                branch: subcommand.branch,
                ref: subcommand.ref,
                scopes: subcommand.scopes,
                force: subcommand.force,
                worktreeRoot: invocationCwd(),
            });
            return;
        }
        case "agent": {
            await requireAuth();
            process.stderr.write(`Direct CLI agent launch for '${subcommand.agentId}' is not available in v1. Use Bonnie through ACP/MCP clients (OpenCode, Paseo, or the Bonnie Codes VS Code extension).\n`);
            process.exit(1);
        }
        case "acp": {
            await requireAuth();
            const transport = createAcpStdioTransport({
                worktreeRoot: subcommand.worktreeRoot,
            });
            process.on("uncaughtException", (error) => {
                process.stderr.write(`bonnie acp: uncaught exception: ${String(error)}\n`);
                process.exit(1);
            });
            process.on("unhandledRejection", (reason) => {
                process.stderr.write(`bonnie acp: unhandled rejection: ${String(reason)}\n`);
                process.exit(1);
            });
            await transport.start();
            return;
        }
        case "mcp": {
            process.on("uncaughtException", (error) => {
                const safeError = buildSafeHarnessError(error, "mcp-server");
                process.stderr.write(`bonnie mcp: ${safeError.summary.message}\n`);
                process.exit(1);
            });
            process.on("unhandledRejection", (reason) => {
                const safeError = buildSafeHarnessError(reason, "mcp-server");
                process.stderr.write(`bonnie mcp: ${safeError.summary.message}\n`);
                process.exit(1);
            });
            await startMcpServer({ worktreeRoot: subcommand.worktreeRoot });
            return;
        }
        case "setup": {
            await requireAuth();
            const client = subcommand.client;
            if (client === undefined) {
                process.stdout.write("Available: opencode, paseo, vscode\n");
                return;
            }
            switch (client) {
                case "opencode": {
                    await setupOpencode();
                    return;
                }
                case "paseo": {
                    await setupPaseo();
                    return;
                }
                case "vscode": {
                    await setupVscode();
                    return;
                }
                default: {
                    process.stderr.write(`Error: Unknown client: ${client}\nAvailable: opencode, paseo, vscode\n`);
                    process.exit(1);
                }
            }
        }
        case "memory": {
            if (subcommand.memorySubcommand === "configure") {
                await configureMemoryEndpoint({
                    endpointUrl: subcommand.endpointUrl,
                    mode: subcommand.mode,
                });
            }
            else if (subcommand.memorySubcommand === "start-local") {
                await startLocalMemory({
                    port: subcommand.port,
                    authStrategy: subcommand.authStrategy,
                });
            }
            else if (subcommand.memorySubcommand === "stop-local") {
                await stopLocalMemory();
            }
            return;
        }
        case "bootstrap": {
            await requireAuth();
            const worktreeRoot = invocationCwd();
            await runBootstrap(worktreeRoot);
            process.stderr.write(`Bonnie is ready.\n`);
            return;
        }
    }
}
await main();
//# sourceMappingURL=cli.js.map