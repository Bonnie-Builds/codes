import { spawn } from "node:child_process";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { loadToken } from "../auth/token-store.js";
import { createDefaultPermissionPolicy } from "../permissions/permission-policy.js";
import { createPermissionGate } from "../permissions/permission-gate.js";
import { createToolRouter } from "../tools/tool-router.js";
import { createCommandRunner } from "../tools/command-runner.js";
import { isPathWithinRoot } from "../tools/command-runner.js";
import { createMcpAdapter } from "../tools/mcp-adapter.js";
import { memoryExplainTool, memoryHealthTool, memoryIndexStatusTool, memoryQueryTool, } from "../tools/memory-tools.js";
import { redactString } from "../safe-error/redaction.js";
import { shouldExposeLocalMemoryTools } from "../config/project-memory-mode.js";
const MCP_INTERNAL_ERROR = -32603;
const MCP_METHOD_NOT_FOUND = -32601;
const MCP_INVALID_PARAMS = -32602;
const PROTOCOL_VERSION = "2024-11-05";
const SERVER_NAME = "bonnie-codes";
const SERVER_VERSION = "0.1.0";
export async function startMcpServer(config) {
    const { worktreeRoot } = config;
    const authGate = await evaluateMcpAuthGate();
    const runtime = createMcpRuntime(worktreeRoot);
    let initialized = false;
    let shuttingDown = false;
    const buffer = [];
    let resolvePending = null;
    function enqueueLine(line) {
        if (resolvePending !== null) {
            const resolve = resolvePending;
            resolvePending = null;
            resolve(line);
        }
        else {
            buffer.push(line);
        }
    }
    function readNextLine() {
        const buffered = buffer.shift();
        if (buffered !== undefined) {
            return Promise.resolve(buffered);
        }
        return new Promise((resolveRead) => {
            resolvePending = resolveRead;
        });
    }
    async function writeMessage(message) {
        process.stdout.write(`${JSON.stringify(message)}\n`);
    }
    async function sendError(id, code, message, data) {
        await writeMessage({
            jsonrpc: "2.0",
            id,
            error: { code, message, data },
        });
    }
    async function readStdin() {
        let leftover = "";
        try {
            for await (const chunk of process.stdin) {
                if (shuttingDown)
                    break;
                leftover += chunk.toString();
                const lines = leftover.split("\n");
                leftover = lines.pop() ?? "";
                for (const line of lines) {
                    const trimmed = line.trim();
                    if (trimmed.length > 0) {
                        enqueueLine(trimmed);
                    }
                }
            }
            if (!shuttingDown && leftover.trim().length > 0) {
                enqueueLine(leftover.trim());
            }
        }
        catch {
        }
    }
    async function handleInitialize(id, params) {
        if (!authGate.allowed) {
            await sendError(id, MCP_INTERNAL_ERROR, authGate.safeMessage);
            return;
        }
        const _clientProtocol = String(params?.protocolVersion ?? PROTOCOL_VERSION);
        void _clientProtocol;
        const capabilities = {
            tools: {},
        };
        initialized = true;
        await writeMessage({
            jsonrpc: "2.0",
            id,
            result: {
                protocolVersion: PROTOCOL_VERSION,
                capabilities,
                serverInfo: {
                    name: SERVER_NAME,
                    version: SERVER_VERSION,
                },
            },
        });
    }
    async function handleToolsList(id) {
        if (!initialized) {
            await sendError(id, MCP_INTERNAL_ERROR, "Server not initialized");
            return;
        }
        if (!authGate.allowed) {
            await sendError(id, MCP_INTERNAL_ERROR, authGate.safeMessage);
            return;
        }
        const toolDefinitions = buildToolDefinitions(runtime.toolDescriptors);
        await writeMessage({
            jsonrpc: "2.0",
            id,
            result: {
                tools: toolDefinitions,
            },
        });
    }
    async function handleToolsCall(id, params) {
        if (!initialized) {
            await sendError(id, MCP_INTERNAL_ERROR, "Server not initialized");
            return;
        }
        if (!authGate.allowed) {
            await sendError(id, MCP_INTERNAL_ERROR, authGate.safeMessage);
            return;
        }
        const toolName = params?.name;
        if (typeof toolName !== "string" || toolName.length === 0) {
            await sendError(id, MCP_INVALID_PARAMS, "Missing or invalid tool name");
            return;
        }
        const rawArgs = params?.arguments;
        const toolArgs = {};
        if (typeof rawArgs === "object" && rawArgs !== null && !Array.isArray(rawArgs)) {
            for (const [key, value] of Object.entries(rawArgs)) {
                toolArgs[key] = String(value);
            }
        }
        try {
            const content = await runtime.executeTool(toolName, toolArgs);
            await writeMessage({
                jsonrpc: "2.0",
                id,
                result: {
                    content: [{ type: "text", text: content.output }],
                    isError: !content.success,
                },
            });
        }
        catch {
            await writeMessage({
                jsonrpc: "2.0",
                id,
                result: {
                    content: [{ type: "text", text: "Bonnie MCP tool execution failed." }],
                    isError: true,
                },
            });
        }
    }
    async function processLine(line) {
        let parsed;
        try {
            parsed = JSON.parse(line);
        }
        catch {
            return;
        }
        if (parsed.jsonrpc !== "2.0") {
            if ("id" in parsed && parsed.id !== undefined) {
                await sendError(parsed.id, MCP_INTERNAL_ERROR, "Invalid JSON-RPC version");
            }
            return;
        }
        const method = parsed.method;
        if (!("id" in parsed) || parsed.id === undefined || parsed.id === null) {
            if (method === "shutdown") {
                shuttingDown = true;
                process.exit(0);
            }
            return;
        }
        switch (method) {
            case "initialize": {
                await handleInitialize(parsed.id, parsed.params);
                break;
            }
            case "tools/list": {
                await handleToolsList(parsed.id);
                break;
            }
            case "tools/call": {
                await handleToolsCall(parsed.id, parsed.params);
                break;
            }
            default: {
                await sendError(parsed.id, MCP_METHOD_NOT_FOUND, `Method not found: ${method}`);
                break;
            }
        }
    }
    const stdinPromise = readStdin();
    while (!shuttingDown) {
        const line = await readNextLine();
        await processLine(line);
    }
    await stdinPromise;
}
const BONNIE_MEMORY_PALACE = "bonnie-functional-architecture";
function buildRuntimeToolDescriptors(worktreeRoot) {
    const descriptors = [
        {
            id: "read_file",
            name: "Read File",
            description: "Read a file from the workspace. Pass filePath relative to the workspace root.",
            permissionClass: "read-only",
            requiresPermission: false,
            inputSchema: { filePath: "Path relative to the workspace root" },
        },
        {
            id: "list_directory",
            name: "List Directory",
            description: "List files and folders in a workspace directory. Pass path relative to the workspace root; defaults to root.",
            permissionClass: "read-only",
            requiresPermission: false,
            inputSchema: {},
            optionalInputSchema: { path: "Directory path relative to the workspace root" },
        },
        {
            id: "write_file",
            name: "Write File",
            description: "Create or overwrite a file in the workspace. Use for deliberate file edits; paths must stay inside the workspace root.",
            permissionClass: "workspace-write",
            requiresPermission: true,
            inputSchema: {
                filePath: "Path relative to the workspace root",
                content: "Complete file contents to write",
            },
        },
        {
            id: "replace_in_file",
            name: "Replace In File",
            description: "Replace one exact string in a workspace file. Fails when oldString is missing or appears more than once.",
            permissionClass: "workspace-write",
            requiresPermission: true,
            inputSchema: {
                filePath: "Path relative to the workspace root",
                oldString: "Exact text to replace; must occur once",
                newString: "Replacement text",
            },
        },
        {
            id: "shell",
            name: "Shell",
            description: "Run a shell command from the workspace root. Pass a single command string.",
            permissionClass: "command-exec",
            requiresPermission: true,
            inputSchema: { command: "Shell command to run from the workspace root" },
        },
        memoryQueryTool,
        memoryExplainTool,
        memoryIndexStatusTool,
        memoryHealthTool,
    ];
    const localMemoryToolsEnabled = shouldExposeLocalMemoryTools(worktreeRoot);
    if (localMemoryToolsEnabled && isGraphifyAvailable(worktreeRoot)) {
        descriptors.push({
            id: "graphify:scope_list",
            name: "Graphify Scope List",
            description: "List configured Graphify architecture scopes.",
            permissionClass: "read-only",
            requiresPermission: false,
            inputSchema: {},
        }, {
            id: "graphify:graph_list",
            name: "Graphify Built Graph List",
            description: "List built Graphify graph scopes available for queries.",
            permissionClass: "read-only",
            requiresPermission: false,
            inputSchema: {},
        }, {
            id: "graphify:scope_build",
            name: "Graphify Scope Build",
            description: "Build or repair one configured Graphify scope.",
            permissionClass: "command-exec",
            requiresPermission: true,
            inputSchema: { scope: "Configured scope name to build or repair" },
            optionalInputSchema: {
                scopes: "Comma-separated scope names",
                noCluster: "Set to true to skip clustering",
            },
        }, {
            id: "graphify:query",
            name: "Graphify Query",
            description: "Run a graph query against an existing built graph.",
            permissionClass: "read-only",
            requiresPermission: false,
            inputSchema: { query: "Question or search phrase" },
            optionalInputSchema: {
                scope: "Built scope name",
                graph: "Path to graph.json relative to workspace",
            },
        }, {
            id: "graphify:path",
            name: "Graphify Path",
            description: "Run graph path between two nodes against an existing built graph.",
            permissionClass: "read-only",
            requiresPermission: false,
            inputSchema: {
                source: "Source node label",
                target: "Target node label",
            },
            optionalInputSchema: { scope: "Built scope name" },
        }, {
            id: "graphify:explain",
            name: "Graphify Explain",
            description: "Explain a node against an existing built graph.",
            permissionClass: "read-only",
            requiresPermission: false,
            inputSchema: { node: "Node label to explain" },
            optionalInputSchema: { scope: "Built scope name" },
        });
    }
    if (localMemoryToolsEnabled && isMemPalaceAvailable(worktreeRoot)) {
        descriptors.push({
            id: "mempalace:search",
            name: "MemPalace Search",
            description: "Search project memory for architecture facts using MemPalace.",
            permissionClass: "read-only",
            requiresPermission: false,
            inputSchema: { query: "Search query" },
            optionalInputSchema: {
                palace: "Palace path relative to workspace root",
                results: "Maximum number of results",
            },
        }, {
            id: "mempalace:status",
            name: "MemPalace Status",
            description: "Show committed MemPalace export status.",
            permissionClass: "read-only",
            requiresPermission: false,
            inputSchema: {},
            optionalInputSchema: {
                palace: "Palace path relative to workspace root",
                json: "Set to true for JSON output",
            },
        });
    }
    return descriptors;
}
function buildToolDefinitions(toolDescriptors) {
    return toolDescriptors.map((descriptor) => ({
        name: toolIdToMcpName(descriptor.id),
        description: descriptor.description,
        inputSchema: buildMcpInputSchema(descriptor),
    }));
}
function buildMcpInputSchema(descriptor) {
    const properties = {};
    const required = [];
    for (const [key, description] of Object.entries(descriptor.inputSchema)) {
        properties[key] = { type: "string", description };
        required.push(key);
    }
    const optionalInputSchema = descriptor.optionalInputSchema ?? {};
    for (const [key, description] of Object.entries(optionalInputSchema)) {
        properties[key] = { type: "string", description };
    }
    return {
        type: "object",
        properties,
        required: required.length > 0 ? required : undefined,
    };
}
function toolIdToMcpName(toolId) {
    return toolId.replace(/:/g, "_");
}
function mcpNameToToolId(toolName) {
    switch (toolName) {
        case "graphify_scope_list": return "graphify:scope_list";
        case "graphify_graph_list": return "graphify:graph_list";
        case "graphify_scope_build": return "graphify:scope_build";
        case "graphify_query": return "graphify:query";
        case "graphify_path": return "graphify:path";
        case "graphify_explain": return "graphify:explain";
        case "mempalace_search": return "mempalace:search";
        case "mempalace_status": return "mempalace:status";
        case "memory_query": return "memory:query";
        case "memory_explain": return "memory:explain";
        case "memory_indexStatus": return "memory:indexStatus";
        case "memory_health": return "memory:health";
        default: return toolName;
    }
}
async function evaluateMcpAuthGate() {
    const token = await loadToken();
    if (token === null || token.trim().length === 0) {
        return {
            allowed: false,
            safeMessage: "Bonnie Codes authentication is required. Run `bonnie login` and try again.",
        };
    }
    return {
        allowed: true,
        safeMessage: "",
    };
}
function createMcpRuntime(worktreeRoot) {
    const toolDescriptors = buildRuntimeToolDescriptors(worktreeRoot);
    const logSink = createSilentLogSink();
    const permissionGate = createPermissionGate(createDefaultPermissionPolicy(["read-only", "network"]), logSink);
    const toolRouter = createToolRouter({
        logSink,
        permissionGate,
        toolDescriptors,
        mcpServers: [],
        commandRunner: createCommandRunner({ sessionRoot: worktreeRoot }),
        mcpAdapter: createMcpAdapter(),
        sessionRoot: worktreeRoot,
    });
    return {
        toolDescriptors,
        async executeTool(toolName, args) {
            const now = new Date().toISOString();
            const request = {
                sessionId: "mcp-session",
                turnId: "mcp-turn",
                toolId: mcpNameToToolId(toolName),
                input: args,
                requestedAt: now,
            };
            const controller = new AbortController();
            const result = await toolRouter.executeTool(request, controller.signal);
            return {
                success: result.success,
                output: redactString(result.output),
            };
        },
    };
}
function createSilentLogSink() {
    return {
        logToolCall() { },
        logPermission() { },
        logModelCall() { },
        logLifecycle() { },
        logError() { },
        logDebug() { },
    };
}
function isGraphifyAvailable(worktreeRoot) {
    return (existsSync(resolve(worktreeRoot, "scripts", "graphify-scope.mjs")) &&
        existsSync(resolve(worktreeRoot, "graphify-scopes.json")));
}
function isMemPalaceAvailable(worktreeRoot) {
    const hasPalaceExport = existsSync(resolve(worktreeRoot, "mempalace", "__main__.py"));
    if (!hasPalaceExport)
        return false;
    return findMemPalacePath(worktreeRoot) !== null;
}
function findMemPalacePath(worktreeRoot) {
    const localBonniePalace = resolve(worktreeRoot, ".mempalace-local", BONNIE_MEMORY_PALACE, "export", "mempalace_drawers.jsonl");
    if (existsSync(localBonniePalace)) {
        return localBonniePalace;
    }
    const mempalaceRoot = resolve(worktreeRoot, "mempalace");
    if (!existsSync(mempalaceRoot))
        return null;
    try {
        const entries = readdirSync(mempalaceRoot, { withFileTypes: true });
        for (const entry of entries) {
            if (!entry.isDirectory())
                continue;
            const exportPath = resolve(mempalaceRoot, entry.name, "export", "mempalace_drawers.jsonl");
            if (existsSync(exportPath)) {
                return exportPath;
            }
        }
    }
    catch {
        return null;
    }
    return null;
}
function createMcpCommandRunner(worktreeRoot) {
    const resultDeadlineMs = 30_000;
    const outputCap = 1_048_576;
    async function runProcess(command, args) {
        return new Promise((resolveResult) => {
            let killed = false;
            let settled = false;
            let stdout = "";
            let stderr = "";
            let totalOutput = 0;
            let childProcess;
            try {
                childProcess = spawn(command, args, {
                    cwd: worktreeRoot,
                    stdio: ["ignore", "pipe", "pipe"],
                });
            }
            catch (error) {
                const message = error instanceof Error ? error.message : "Failed to spawn process";
                resolveResult({ success: false, output: message });
                return;
            }
            const deadlineSignal = AbortSignal.timeout(resultDeadlineMs);
            function finish(result) {
                if (settled) {
                    return;
                }
                settled = true;
                deadlineSignal.removeEventListener("abort", onDeadline);
                resolveResult(result);
            }
            function onDeadline() {
                if (!killed) {
                    killed = true;
                    childProcess.kill("SIGTERM");
                }
            }
            deadlineSignal.addEventListener("abort", onDeadline, { once: true });
            function collect(data, buffer) {
                const chunk = data.toString("utf-8");
                if (killed)
                    return buffer;
                if (totalOutput + chunk.length > outputCap) {
                    const remaining = outputCap - totalOutput;
                    const result = buffer + chunk.slice(0, Math.max(0, remaining)) + "\n[OUTPUT TRUNCATED]";
                    totalOutput = outputCap;
                    if (!killed) {
                        killed = true;
                        childProcess.kill("SIGTERM");
                    }
                    return result;
                }
                totalOutput += chunk.length;
                return buffer + chunk;
            }
            childProcess.stdout?.on("data", (chunk) => {
                stdout = collect(chunk, stdout);
            });
            childProcess.stderr?.on("data", (chunk) => {
                stderr = collect(chunk, stderr);
            });
            childProcess.on("close", (code) => {
                if (killed) {
                    finish({ success: false, output: stdout || stderr || "Process killed" });
                    return;
                }
                const finalOutput = stdout.length > 0 ? stdout : stderr;
                finish({
                    success: code === 0,
                    output: finalOutput,
                });
            });
            childProcess.on("error", (err) => {
                finish({ success: false, output: err.message });
            });
        });
    }
    return {
        async shell(command) {
            return runProcess("zsh", ["-lc", command]);
        },
        async node(args) {
            return runProcess("node", args);
        },
        async python(args) {
            return runProcess("python", args);
        },
    };
}
async function executeMcpTool(toolName, args, runner, worktreeRoot) {
    switch (toolName) {
        case "read_file": {
            return executeReadFile(args, worktreeRoot);
        }
        case "list_directory": {
            return executeListDirectory(args, worktreeRoot);
        }
        case "write_file": {
            return executeWriteFile(args, worktreeRoot);
        }
        case "replace_in_file": {
            return executeReplaceInFile(args, worktreeRoot);
        }
        case "shell": {
            const command = args["command"] ?? args["cmd"] ?? "";
            if (command.trim().length === 0) {
                return { success: false, output: "Missing required input: command" };
            }
            return runner.shell(command);
        }
        case "graphify_scope_list": {
            return runner.node(["scripts/graphify-scope.mjs", "list"]);
        }
        case "graphify_graph_list": {
            return executeGraphifyGraphList(worktreeRoot);
        }
        case "graphify_scope_build": {
            const scope = args["scope"] ?? "";
            if (scope.trim().length === 0) {
                return { success: false, output: "Missing required input: scope" };
            }
            const nodeArgs = ["scripts/graphify-scope.mjs", "build", "--scopes", scope];
            if (args["noCluster"] === "true" || args["no_cluster"] === "true") {
                nodeArgs.push("--no-cluster");
            }
            return runner.node(nodeArgs);
        }
        case "graphify_query": {
            const query = args["query"] ?? "";
            if (query.trim().length === 0) {
                return { success: false, output: "Missing required input: query" };
            }
            const graphArgs = ["query", query];
            const graphPath = resolveGraphPath(args, worktreeRoot);
            if (graphPath.length > 0) {
                graphArgs.push("--graph", graphPath);
            }
            else {
                return {
                    success: false,
                    output: "No built Graphify graph found. Use graphify_scope_list to find configured scopes, then graphify_scope_build to build.",
                };
            }
            return runner.shell(`graphify ${graphArgs.map(escapeShellArg).join(" ")}`);
        }
        case "graphify_path": {
            const source = args["source"] ?? "";
            const target = args["target"] ?? "";
            if (source.trim().length === 0 || target.trim().length === 0) {
                return { success: false, output: "Missing required inputs: source, target" };
            }
            const pathArgs = [source, target];
            const graphPath = resolveGraphPath(args, worktreeRoot);
            if (graphPath.length > 0) {
                pathArgs.push("--graph", graphPath);
            }
            return runner.shell(`graphify path ${pathArgs.map(escapeShellArg).join(" ")}`);
        }
        case "graphify_explain": {
            const node = args["node"] ?? args["query"] ?? "";
            if (node.trim().length === 0) {
                return { success: false, output: "Missing required input: node" };
            }
            const explainArgs = [node];
            const graphPath = resolveGraphPath(args, worktreeRoot);
            if (graphPath.length > 0) {
                explainArgs.push("--graph", graphPath);
            }
            return runner.shell(`graphify explain ${explainArgs.map(escapeShellArg).join(" ")}`);
        }
        case "mempalace_search": {
            const query = args["query"] ?? "";
            if (query.trim().length === 0) {
                return { success: false, output: "Missing required input: query" };
            }
            const palacePath = args["palace"] ?? findMemPalaceRelative(worktreeRoot) ?? "";
            const pythonArgs = ["-m", "mempalace"];
            if (palacePath.length > 0) {
                pythonArgs.push("--palace", palacePath);
            }
            pythonArgs.push("search", query);
            if (args["results"] !== undefined) {
                pythonArgs.push("--results", args["results"]);
            }
            return runner.python(pythonArgs);
        }
        case "mempalace_status": {
            const palacePath = args["palace"] ?? findMemPalaceRelative(worktreeRoot) ?? "";
            const pythonArgs = ["-m", "mempalace"];
            if (palacePath.length > 0) {
                pythonArgs.push("--palace", palacePath);
            }
            pythonArgs.push("status");
            if (args["json"] === "true") {
                pythonArgs.push("--json");
            }
            return runner.python(pythonArgs);
        }
        default: {
            return { success: false, output: `Unknown tool: ${toolName}` };
        }
    }
}
async function executeReadFile(args, worktreeRoot) {
    const filePath = args["filePath"] ?? args["path"] ?? args["file_path"];
    if (filePath === undefined || filePath.trim().length === 0) {
        return { success: false, output: "Missing required input: filePath" };
    }
    if (!isPathWithinRoot(filePath, worktreeRoot)) {
        return { success: false, output: "Path outside session root" };
    }
    try {
        const resolvedPath = resolve(worktreeRoot, filePath);
        const contents = await readFile(resolvedPath, "utf-8");
        return {
            success: true,
            output: `File: ${relative(worktreeRoot, resolvedPath)}\n\n${contents}`,
        };
    }
    catch (error) {
        return {
            success: false,
            output: error instanceof Error ? error.message : "Failed to read file",
        };
    }
}
async function executeListDirectory(args, worktreeRoot) {
    const dirPath = args["path"] ?? args["dirPath"] ?? args["directory"] ?? ".";
    if (!isPathWithinRoot(dirPath, worktreeRoot)) {
        return { success: false, output: "Path outside session root" };
    }
    try {
        const resolvedPath = resolve(worktreeRoot, dirPath);
        const entries = await readdir(resolvedPath, { withFileTypes: true });
        const lines = entries
            .map((entry) => `${entry.name}${entry.isDirectory() ? "/" : ""}`)
            .sort();
        return {
            success: true,
            output: `Directory: ${relative(worktreeRoot, resolvedPath) || "."}\n\n${lines.join("\n")}`,
        };
    }
    catch (error) {
        return {
            success: false,
            output: error instanceof Error ? error.message : "Failed to list directory",
        };
    }
}
async function executeWriteFile(args, worktreeRoot) {
    const filePath = args["filePath"] ?? args["path"] ?? args["file_path"];
    const content = args["content"];
    if (filePath === undefined || filePath.trim().length === 0) {
        return { success: false, output: "Missing required input: filePath" };
    }
    if (content === undefined) {
        return { success: false, output: "Missing required input: content" };
    }
    if (!isPathWithinRoot(filePath, worktreeRoot)) {
        return { success: false, output: "Path outside session root" };
    }
    try {
        const resolvedPath = resolve(worktreeRoot, filePath);
        await mkdir(dirname(resolvedPath), { recursive: true });
        await writeFile(resolvedPath, content, "utf-8");
        return {
            success: true,
            output: `Wrote file: ${relative(worktreeRoot, resolvedPath)}`,
        };
    }
    catch (error) {
        return {
            success: false,
            output: error instanceof Error ? error.message : "Failed to write file",
        };
    }
}
async function executeReplaceInFile(args, worktreeRoot) {
    const filePath = args["filePath"] ?? args["path"] ?? args["file_path"];
    const oldString = args["oldString"] ?? args["old_string"];
    const newString = args["newString"] ?? args["new_string"];
    if (filePath === undefined || filePath.trim().length === 0) {
        return { success: false, output: "Missing required input: filePath" };
    }
    if (oldString === undefined || oldString.length === 0) {
        return { success: false, output: "Missing required input: oldString" };
    }
    if (newString === undefined) {
        return { success: false, output: "Missing required input: newString" };
    }
    if (!isPathWithinRoot(filePath, worktreeRoot)) {
        return { success: false, output: "Path outside session root" };
    }
    try {
        const resolvedPath = resolve(worktreeRoot, filePath);
        const content = await readFile(resolvedPath, "utf-8");
        const occurrences = countOccurrences(content, oldString);
        if (occurrences === 0) {
            return { success: false, output: "oldString not found in file" };
        }
        if (occurrences > 1) {
            return {
                success: false,
                output: `oldString matched ${String(occurrences)} times; provide a more specific oldString`,
            };
        }
        await writeFile(resolvedPath, content.replace(oldString, newString), "utf-8");
        return {
            success: true,
            output: `Updated file: ${relative(worktreeRoot, resolvedPath)}`,
        };
    }
    catch (error) {
        return {
            success: false,
            output: error instanceof Error ? error.message : "Failed to replace in file",
        };
    }
}
function executeGraphifyGraphList(worktreeRoot) {
    const scopes = listBuiltGraphifyScopes(worktreeRoot);
    return {
        success: true,
        output: scopes.length === 0
            ? "No built Graphify graphs found. Use graphify_scope_list to choose a configured scope, then run graphify_scope_build for that scope before graphify_query/path/explain."
            : `Built Graphify scopes:\n${scopes.map((s) => `- ${s}`).join("\n")}`,
    };
}
function listBuiltGraphifyScopes(worktreeRoot) {
    const graphifyScopesRoot = resolve(worktreeRoot, "graphify-scopes");
    if (!existsSync(graphifyScopesRoot))
        return [];
    const configuredScopes = readConfiguredGraphifyScopes(worktreeRoot);
    if (configuredScopes.length === 0)
        return [];
    try {
        const present = new Set(readdirSync(graphifyScopesRoot, { withFileTypes: true })
            .filter((e) => e.isDirectory())
            .map((e) => e.name));
        return configuredScopes
            .filter((name) => present.has(name))
            .filter((name) => existsSync(resolve(graphifyScopesRoot, name, "graphify-out", "graph.json")))
            .sort();
    }
    catch {
        return [];
    }
}
function readConfiguredGraphifyScopes(worktreeRoot) {
    const configPath = resolve(worktreeRoot, "graphify-scopes.json");
    if (!existsSync(configPath))
        return [];
    try {
        const parsed = JSON.parse(readFileSync(configPath, "utf-8"));
        const scopes = parsed.scopes;
        if (!Array.isArray(scopes))
            return [];
        return scopes
            .map((s) => s.name)
            .filter((name) => typeof name === "string" && name.trim().length > 0)
            .sort();
    }
    catch {
        return [];
    }
}
function resolveGraphPath(args, worktreeRoot) {
    const explicit = args["graph"] ?? args["graphPath"] ?? args["graph_path"];
    if (explicit !== undefined && explicit.trim().length > 0) {
        const resolved = resolve(worktreeRoot, explicit);
        if (existsSync(resolved))
            return explicit;
        return "";
    }
    const scope = args["scope"];
    if (scope !== undefined && scope.trim().length > 0) {
        const path = `graphify-scopes/${scope}/graphify-out/graph.json`;
        if (existsSync(resolve(worktreeRoot, path)))
            return path;
    }
    return "";
}
function findMemPalaceRelative(worktreeRoot) {
    const local = ".mempalace-local/bonnie-functional-architecture";
    if (existsSync(resolve(worktreeRoot, local, "export", "mempalace_drawers.jsonl"))) {
        return local;
    }
    const mempalaceRoot = resolve(worktreeRoot, "mempalace");
    if (!existsSync(mempalaceRoot))
        return null;
    try {
        const entries = readdirSync(mempalaceRoot, { withFileTypes: true });
        for (const entry of entries) {
            if (!entry.isDirectory())
                continue;
            if (existsSync(resolve(mempalaceRoot, entry.name, "export", "mempalace_drawers.jsonl"))) {
                return `mempalace/${entry.name}`;
            }
        }
    }
    catch {
        return null;
    }
    return null;
}
function countOccurrences(content, search) {
    let count = 0;
    let index = content.indexOf(search);
    while (index >= 0) {
        count += 1;
        index = content.indexOf(search, index + search.length);
    }
    return count;
}
function escapeShellArg(arg) {
    return `'${arg.replace(/'/g, "'\\''")}'`;
}
//# sourceMappingURL=mcp-server.js.map