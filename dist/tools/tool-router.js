import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { createToolCallReceipt } from "../observability/log-sink.js";
import { redactString } from "../safe-error/redaction.js";
import { isPathWithinRoot } from "./command-runner.js";
import { MemoryClient } from "./memory-client.js";
import { buildHookPayload } from "../agent-loop/hook-registry.js";
const RECEIPT_VERSION = 1;
const BONNIE_MEMORY_PALACE = "bonnie-functional-architecture";
export const DELEGATION_TOOL_ID = "bonnie:delegate_task";
export function createToolRouter(config) {
    const { logSink, permissionGate, toolDescriptors, mcpServers, commandRunner, mcpAdapter, sessionRoot, hookRegistry, getSubagentRuntime, } = config;
    const descriptorMap = new Map();
    for (const desc of toolDescriptors) {
        descriptorMap.set(desc.id, desc);
    }
    const mcpServerMap = new Map();
    for (const server of mcpServers) {
        mcpServerMap.set(server.id, server);
    }
    return {
        async executeTool(request, signal) {
            const toolId = request.toolId;
            const completedAt = new Date().toISOString();
            const inputSummary = buildInputSummary(request);
            try {
                if (signal.aborted) {
                    return buildAndLogResult(logSink, request, inputSummary, false, "Operation cancelled", "cancelled", completedAt);
                }
                const descriptor = descriptorMap.get(toolId);
                if (descriptor === undefined) {
                    return buildAndLogResult(logSink, request, inputSummary, false, `Unknown tool: '${toolId}'`, "configuration_missing", completedAt);
                }
                if (request.toolId === DELEGATION_TOOL_ID) {
                    const authorizationResult = authorizeDelegationTool(request, sessionRoot, getSubagentRuntime);
                    if (!authorizationResult.success) {
                        logToolReceipt(logSink, request, inputSummary, authorizationResult);
                        return authorizationResult;
                    }
                }
                const preHook = await runToolHook(hookRegistry, "pre-tool", request, descriptor, signal);
                if (preHook.blocked) {
                    return buildAndLogResult(logSink, request, inputSummary, false, "Pre-tool hook failed", "tool_failed", completedAt);
                }
                const permissionRequest = {
                    sessionId: request.sessionId,
                    turnId: request.turnId,
                    toolId: descriptor.id,
                    toolName: descriptor.name,
                    actionSummary: inputSummary,
                    permissionClass: descriptor.permissionClass,
                    requestedAt: request.requestedAt,
                };
                const decision = await permissionGate.checkPermission(permissionRequest, signal);
                if (decision.outcome !== "allowed") {
                    return buildAndLogResult(logSink, request, inputSummary, false, decision.reason ?? "Permission denied", "permission_denied", completedAt);
                }
                const result = request.toolId === DELEGATION_TOOL_ID
                    ? await executeDelegationTool(request, sessionRoot, getSubagentRuntime, signal)
                    : await routeByClass(descriptor.permissionClass, request, descriptor, commandRunner, mcpAdapter, mcpServerMap, sessionRoot, signal);
                const redactedOutput = redactString(result.output);
                const finalResult = {
                    ...result,
                    output: redactedOutput,
                };
                logToolReceipt(logSink, request, inputSummary, finalResult);
                await runToolHook(hookRegistry, "post-tool", request, descriptor, signal, finalResult);
                return finalResult;
            }
            catch (error) {
                const message = error instanceof Error ? error.message : "Tool execution failed";
                return buildAndLogResult(logSink, request, inputSummary, false, message, "tool_failed", completedAt);
            }
        },
    };
}
async function routeByClass(permissionClass, request, descriptor, commandRunner, mcpAdapter, mcpServerMap, sessionRoot, signal) {
    if (request.toolId === "read_file") {
        return await executeReadFileTool(request, sessionRoot);
    }
    if (request.toolId === "list_directory") {
        return await executeListDirectoryTool(request, sessionRoot);
    }
    if (request.toolId === "write_file") {
        return await executeWriteFileTool(request, sessionRoot);
    }
    if (request.toolId === "replace_in_file") {
        return await executeReplaceInFileTool(request, sessionRoot);
    }
    if (request.toolId === "shell") {
        return await executeShellTool(request, commandRunner, signal);
    }
    if (request.toolId === "graphify:graph_list") {
        return executeGraphifyGraphListTool(sessionRoot);
    }
    if (request.toolId.startsWith("memory:")) {
        return await executeMemoryTool(request);
    }
    switch (permissionClass) {
        case "read-only":
        case "command-exec": {
            if (descriptor.id.startsWith("mempalace:") && !hasCallableMemPalace(request.input, sessionRoot)) {
                return {
                    success: false,
                    output: "No project MemPalace palace is configured for this repository.",
                    errorCode: "configuration_missing",
                    completedAt: new Date().toISOString(),
                };
            }
            const graphifyValidation = validateGraphifyCommandInput(descriptor.id, request.input, sessionRoot);
            if (graphifyValidation !== null) {
                return graphifyValidation;
            }
            const cmdRequest = {
                sessionId: request.sessionId,
                turnId: request.turnId,
                commandName: resolveCommandName(descriptor.id),
                args: buildCliArgs(descriptor.id, request.input, sessionRoot),
                requestedAt: request.requestedAt,
            };
            const cmdResult = await commandRunner.execute(cmdRequest, signal);
            return {
                success: cmdResult.success,
                output: cmdResult.output,
                errorCode: cmdResult.errorCode,
                completedAt: cmdResult.completedAt,
            };
        }
        case "mcp": {
            const { serverId, toolName } = parseMcpToolId(request.toolId);
            const server = mcpServerMap.get(serverId);
            if (server === undefined) {
                return {
                    success: false,
                    output: `MCP server '${serverId}' not found in manifest`,
                    errorCode: "configuration_missing",
                    completedAt: new Date().toISOString(),
                };
            }
            const mcpResult = await mcpAdapter.executeToolCall(toolName, request.input, server, sessionRoot, signal);
            return {
                success: mcpResult.success,
                output: mcpResult.output,
                errorCode: mcpResult.errorCode,
                completedAt: mcpResult.completedAt,
            };
        }
        case "browser-devtools": {
            const server = mcpServerMap.get("chrome-devtools");
            if (server === undefined) {
                return {
                    success: false,
                    output: "Chrome DevTools MCP server not configured. Install Chrome or Chromium.",
                    errorCode: "browser_tool_unavailable",
                    completedAt: new Date().toISOString(),
                };
            }
            const mcpResult = await mcpAdapter.executeToolCall(request.toolId, request.input, server, sessionRoot, signal);
            return {
                success: mcpResult.success,
                output: mcpResult.output,
                errorCode: mcpResult.errorCode,
                completedAt: mcpResult.completedAt,
            };
        }
        case "future-service-bridge": {
            return {
                success: false,
                output: `App-builder is not available in V1 (tool: '${descriptor.name}')`,
                errorCode: "tool_failed",
                completedAt: new Date().toISOString(),
            };
        }
        default: {
            return {
                success: false,
                output: `ACP client tool '${descriptor.name}' is not yet available (Phase 7)`,
                errorCode: "tool_failed",
                completedAt: new Date().toISOString(),
            };
        }
    }
}
async function executeReadFileTool(request, sessionRoot) {
    const filePath = request.input["filePath"] ?? request.input["path"] ?? request.input["file_path"];
    if (filePath === undefined || filePath.trim().length === 0) {
        return {
            success: false,
            output: "Missing required input: filePath",
            errorCode: "tool_failed",
            completedAt: new Date().toISOString(),
        };
    }
    if (!isPathWithinRoot(filePath, sessionRoot)) {
        return {
            success: false,
            output: "Path outside session root",
            errorCode: "permission_denied",
            completedAt: new Date().toISOString(),
        };
    }
    try {
        const resolvedPath = resolve(sessionRoot, filePath);
        const relativePath = relative(sessionRoot, resolvedPath);
        const contents = await readFile(resolvedPath, "utf-8");
        return {
            success: true,
            output: `File: ${relativePath}\n\n${contents}`,
            completedAt: new Date().toISOString(),
        };
    }
    catch (error) {
        const message = error instanceof Error
            ? error.message
            : "Failed to read file";
        return {
            success: false,
            output: message,
            errorCode: "tool_failed",
            completedAt: new Date().toISOString(),
        };
    }
}
async function executeListDirectoryTool(request, sessionRoot) {
    const dirPath = request.input["path"] ?? request.input["dirPath"] ?? request.input["directory"] ?? ".";
    if (!isPathWithinRoot(dirPath, sessionRoot)) {
        return {
            success: false,
            output: "Path outside session root",
            errorCode: "permission_denied",
            completedAt: new Date().toISOString(),
        };
    }
    try {
        const resolvedPath = resolve(sessionRoot, dirPath);
        const entries = await readdir(resolvedPath, { withFileTypes: true });
        const lines = entries
            .map((entry) => `${entry.name}${entry.isDirectory() ? "/" : ""}`)
            .sort();
        const relativePath = relative(sessionRoot, resolvedPath) || ".";
        return {
            success: true,
            output: `Directory: ${relativePath}\n\n${lines.join("\n")}`,
            completedAt: new Date().toISOString(),
        };
    }
    catch (error) {
        return {
            success: false,
            output: errorToMessage(error),
            errorCode: "tool_failed",
            completedAt: new Date().toISOString(),
        };
    }
}
async function executeWriteFileTool(request, sessionRoot) {
    const filePath = request.input["filePath"] ?? request.input["path"] ?? request.input["file_path"];
    const content = request.input["content"];
    if (filePath === undefined || filePath.trim().length === 0) {
        return {
            success: false,
            output: "Missing required input: filePath",
            errorCode: "tool_failed",
            completedAt: new Date().toISOString(),
        };
    }
    if (content === undefined) {
        return {
            success: false,
            output: "Missing required input: content",
            errorCode: "tool_failed",
            completedAt: new Date().toISOString(),
        };
    }
    if (!isPathWithinRoot(filePath, sessionRoot)) {
        return {
            success: false,
            output: "Path outside session root",
            errorCode: "permission_denied",
            completedAt: new Date().toISOString(),
        };
    }
    try {
        const resolvedPath = resolve(sessionRoot, filePath);
        await mkdir(dirname(resolvedPath), { recursive: true });
        await writeFile(resolvedPath, content, "utf-8");
        return {
            success: true,
            output: `Wrote file: ${relative(sessionRoot, resolvedPath)}`,
            completedAt: new Date().toISOString(),
        };
    }
    catch (error) {
        return {
            success: false,
            output: errorToMessage(error),
            errorCode: "tool_failed",
            completedAt: new Date().toISOString(),
        };
    }
}
async function executeReplaceInFileTool(request, sessionRoot) {
    const filePath = request.input["filePath"] ?? request.input["path"] ?? request.input["file_path"];
    const oldString = request.input["oldString"] ?? request.input["old_string"];
    const newString = request.input["newString"] ?? request.input["new_string"];
    if (filePath === undefined || filePath.trim().length === 0) {
        return {
            success: false,
            output: "Missing required input: filePath",
            errorCode: "tool_failed",
            completedAt: new Date().toISOString(),
        };
    }
    if (oldString === undefined || oldString.length === 0) {
        return {
            success: false,
            output: "Missing required input: oldString",
            errorCode: "tool_failed",
            completedAt: new Date().toISOString(),
        };
    }
    if (newString === undefined) {
        return {
            success: false,
            output: "Missing required input: newString",
            errorCode: "tool_failed",
            completedAt: new Date().toISOString(),
        };
    }
    if (!isPathWithinRoot(filePath, sessionRoot)) {
        return {
            success: false,
            output: "Path outside session root",
            errorCode: "permission_denied",
            completedAt: new Date().toISOString(),
        };
    }
    try {
        const resolvedPath = resolve(sessionRoot, filePath);
        const content = await readFile(resolvedPath, "utf-8");
        const occurrences = countOccurrences(content, oldString);
        if (occurrences === 0) {
            return {
                success: false,
                output: "oldString not found in file",
                errorCode: "tool_failed",
                completedAt: new Date().toISOString(),
            };
        }
        if (occurrences > 1) {
            return {
                success: false,
                output: `oldString matched ${String(occurrences)} times; provide a more specific oldString`,
                errorCode: "tool_failed",
                completedAt: new Date().toISOString(),
            };
        }
        await writeFile(resolvedPath, content.replace(oldString, newString), "utf-8");
        return {
            success: true,
            output: `Updated file: ${relative(sessionRoot, resolvedPath)}`,
            completedAt: new Date().toISOString(),
        };
    }
    catch (error) {
        return {
            success: false,
            output: errorToMessage(error),
            errorCode: "tool_failed",
            completedAt: new Date().toISOString(),
        };
    }
}
async function executeShellTool(request, commandRunner, signal) {
    const command = request.input["command"] ?? request.input["cmd"];
    if (command === undefined || command.trim().length === 0) {
        return {
            success: false,
            output: "Missing required input: command",
            errorCode: "tool_failed",
            completedAt: new Date().toISOString(),
        };
    }
    const cmdRequest = {
        sessionId: request.sessionId,
        turnId: request.turnId,
        commandName: "zsh",
        args: ["-lc", command],
        requestedAt: request.requestedAt,
    };
    const cmdResult = await commandRunner.execute(cmdRequest, signal);
    return {
        success: cmdResult.success,
        output: cmdResult.output,
        errorCode: cmdResult.errorCode,
        completedAt: cmdResult.completedAt,
    };
}
function executeGraphifyGraphListTool(sessionRoot) {
    const scopes = listBuiltGraphifyScopes(sessionRoot);
    return {
        success: true,
        output: scopes.length === 0
            ? "No built Graphify graphs found. Use graphify_scope_list to choose a configured scope, then run graphify_scope_build for that scope before graphify_query/path/explain."
            : `Built Graphify scopes:\n${scopes.map((scope) => `- ${scope}`).join("\n")}`,
        completedAt: new Date().toISOString(),
    };
}
function authorizeDelegationTool(request, sessionRoot, getSubagentRuntime) {
    const runtime = getSubagentRuntime?.() ?? null;
    if (runtime === null) {
        return {
            success: false,
            output: "Subagent runtime is not configured for this session.",
            errorCode: "configuration_missing",
            completedAt: new Date().toISOString(),
        };
    }
    const parentAgentId = request.agentId;
    if (parentAgentId === undefined || parentAgentId.trim().length === 0) {
        return {
            success: false,
            output: "Delegation requires an active parent agent.",
            errorCode: "permission_denied",
            completedAt: new Date().toISOString(),
        };
    }
    const targetAgentId = readRequiredInput(request.input, "targetAgentId", "target_agent_id", "agentId");
    const task = readRequiredInput(request.input, "task", "prompt", "instructions");
    if (targetAgentId === null || task === null) {
        return {
            success: false,
            output: "Delegation requires targetAgentId and task.",
            errorCode: "tool_failed",
            completedAt: new Date().toISOString(),
        };
    }
    const authorization = runtime.authorizeLaunch({
        sessionId: request.sessionId,
        parentTurnId: request.turnId,
        parentAgentId,
        targetAgentId,
        task,
        scopedContext: extractDelegationContext(request.input),
        worktreeRoot: sessionRoot,
        requestedAt: request.requestedAt,
        depth: 0,
    });
    if (authorization.allowed) {
        return {
            success: true,
            output: "Delegation authorized.",
            completedAt: new Date().toISOString(),
        };
    }
    return {
        success: false,
        output: authorization.message ?? "Delegation denied.",
        errorCode: authorization.errorCode ?? "permission_denied",
        completedAt: new Date().toISOString(),
    };
}
async function executeDelegationTool(request, sessionRoot, getSubagentRuntime, signal) {
    const runtime = getSubagentRuntime?.() ?? null;
    const parentAgentId = request.agentId;
    const targetAgentId = readRequiredInput(request.input, "targetAgentId", "target_agent_id", "agentId");
    const task = readRequiredInput(request.input, "task", "prompt", "instructions");
    if (runtime === null || parentAgentId === undefined || targetAgentId === null || task === null) {
        return {
            success: false,
            output: "Delegation runtime or required input is missing.",
            errorCode: "configuration_missing",
            completedAt: new Date().toISOString(),
        };
    }
    const result = await runtime.launch({
        sessionId: request.sessionId,
        parentTurnId: request.turnId,
        parentAgentId,
        targetAgentId,
        task,
        scopedContext: extractDelegationContext(request.input),
        worktreeRoot: sessionRoot,
        requestedAt: request.requestedAt,
        depth: 0,
    }, signal);
    return {
        success: result.status === "completed",
        output: JSON.stringify(result),
        errorCode: result.status === "completed" ? undefined : result.diagnostics["errorCode"] ?? "tool_failed",
        completedAt: result.completedAt,
    };
}
function readRequiredInput(input, primary, secondary, tertiary) {
    const value = input[primary] ?? input[secondary] ?? input[tertiary];
    if (value === undefined || value.trim().length === 0) {
        return null;
    }
    return value;
}
function extractDelegationContext(input) {
    const scopedContext = {};
    for (const [key, value] of Object.entries(input)) {
        if (key.startsWith("context.")) {
            scopedContext[key.slice("context.".length)] = value;
        }
    }
    return scopedContext;
}
async function runToolHook(hookRegistry, event, request, descriptor, signal, result) {
    if (hookRegistry === undefined) {
        return { blocked: false };
    }
    const hookResult = await hookRegistry.run(buildHookPayload({
        event,
        sessionId: request.sessionId,
        turnId: request.turnId,
        agentId: request.agentId,
        toolId: request.toolId,
        status: result === undefined ? "pending" : result.success ? "completed" : "error",
        summary: result?.output,
        details: {
            toolName: descriptor.name,
            permissionClass: descriptor.permissionClass,
        },
    }), signal);
    return { blocked: hookResult.blocked };
}
async function executeMemoryTool(request) {
    const client = new MemoryClient();
    const completedAt = new Date().toISOString();
    try {
        switch (request.toolId) {
            case "memory:query": {
                const repoId = request.input["repoId"];
                const query = request.input["query"];
                if (repoId === undefined || repoId.trim().length === 0) {
                    return { success: false, output: "Missing required input: repoId", errorCode: "tool_failed", completedAt };
                }
                if (query === undefined || query.trim().length === 0) {
                    return { success: false, output: "Missing required input: query", errorCode: "tool_failed", completedAt };
                }
                const result = await client.query({
                    repoId,
                    query,
                    branch: request.input["branch"],
                    maxCitations: request.input["maxCitations"] !== undefined ? Number(request.input["maxCitations"]) : undefined,
                });
                if (isMemoryErrorEnvelope(result)) {
                    return memoryErrorToResult(result, completedAt);
                }
                return { success: true, output: JSON.stringify(result, null, 2), completedAt };
            }
            case "memory:explain": {
                const repoId = request.input["repoId"];
                const query = request.input["query"];
                if (repoId === undefined || repoId.trim().length === 0) {
                    return { success: false, output: "Missing required input: repoId", errorCode: "tool_failed", completedAt };
                }
                if (query === undefined || query.trim().length === 0) {
                    return { success: false, output: "Missing required input: query", errorCode: "tool_failed", completedAt };
                }
                const result = await client.explain({
                    repoId,
                    query,
                    branch: request.input["branch"],
                });
                if (isMemoryErrorEnvelope(result)) {
                    return memoryErrorToResult(result, completedAt);
                }
                return { success: true, output: JSON.stringify(result, null, 2), completedAt };
            }
            case "memory:indexStatus": {
                const jobId = request.input["jobId"];
                if (jobId === undefined || jobId.trim().length === 0) {
                    return {
                        success: false,
                        output: "Memory index status requires a jobId for the current cloud endpoint. If you do not have an index job ID or the repo is not indexed yet, run `bonnie login`, `bonnie repo connect`, and `bonnie index` from the repository, then retry.",
                        errorCode: "tool_failed",
                        completedAt,
                    };
                }
                const result = await client.indexStatus(jobId);
                if (isMemoryErrorEnvelope(result)) {
                    return memoryErrorToResult(result, completedAt);
                }
                return { success: true, output: JSON.stringify(result, null, 2), completedAt };
            }
            case "memory:health": {
                const result = await client.health();
                if (isMemoryErrorEnvelope(result)) {
                    return memoryErrorToResult(result, completedAt);
                }
                return { success: true, output: JSON.stringify(result, null, 2), completedAt };
            }
            default:
                return {
                    success: false,
                    output: `Unknown memory tool: '${request.toolId}'`,
                    errorCode: "configuration_missing",
                    completedAt,
                };
        }
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Memory tool execution failed";
        return { success: false, output: message, errorCode: "tool_failed", completedAt };
    }
}
function isMemoryErrorEnvelope(value) {
    if (typeof value !== "object" || value === null) {
        return false;
    }
    const record = value;
    return typeof record["code"] === "string" && typeof record["message"] === "string";
}
function memoryErrorToResult(envelope, completedAt) {
    return {
        success: false,
        output: buildActionableMemoryFailureMessage(envelope),
        errorCode: "tool_failed",
        completedAt,
    };
}
function buildActionableMemoryFailureMessage(envelope) {
    const retryText = envelope.retryable === true
        ? "This may be retryable after the service or endpoint is healthy."
        : "This requires setup or indexing before retrying the project overview.";
    return [
        `Memory service error [${envelope.code}]: ${envelope.message}`,
        retryText,
        "Unblock path: run `bonnie login`, then from this repository run `bonnie repo connect` and `bonnie index`. If the service is unreachable, check your network connection and Bonnie memory endpoint configuration.",
    ].join("\n");
}
function buildInputSummary(request) {
    if (request.toolId === DELEGATION_TOOL_ID) {
        return buildDelegationInputSummary(request.input);
    }
    return buildGenericInputSummary(request.input);
}
function buildGenericInputSummary(input) {
    const entries = Object.entries(input).slice(0, 5);
    const parts = entries.map(([key, value]) => {
        if (isSensitiveInputKey(key)) {
            return `${key}=[REDACTED]`;
        }
        const truncated = value.length > 50 ? value.slice(0, 47) + "..." : value;
        return `${key}=${redactString(truncated)}`;
    });
    if (Object.keys(input).length > 5) {
        parts.push("...");
    }
    return parts.join(", ") || "(no input)";
}
function buildDelegationInputSummary(input) {
    const targetAgentId = input["targetAgentId"] ?? input["target_agent_id"] ?? input["agentId"];
    const taskText = input["task"] ?? input["prompt"] ?? input["instructions"];
    const contextKeys = Object.keys(input)
        .filter((key) => key.startsWith("context."))
        .map((key) => key.slice("context.".length))
        .map(redactMetadataValue)
        .sort();
    const parts = [
        `targetAgentId=${targetAgentId === undefined ? "(missing)" : redactMetadataValue(targetAgentId)}`,
        `taskLength=${String(taskText?.length ?? 0)}`,
        `contextKeyCount=${String(contextKeys.length)}`,
    ];
    if (contextKeys.length > 0) {
        const visibleKeys = contextKeys.slice(0, 5).join("|");
        parts.push(`contextKeys=${visibleKeys}${contextKeys.length > 5 ? "|..." : ""}`);
    }
    return parts.join(", ");
}
function redactMetadataValue(value) {
    const redacted = redactString(value);
    if (redacted.length <= 64) {
        return redacted;
    }
    return `${redacted.slice(0, 61)}...`;
}
function isSensitiveInputKey(key) {
    const normalized = key.toLowerCase();
    return normalized.includes("token") ||
        normalized.includes("secret") ||
        normalized.includes("password") ||
        normalized.includes("authorization") ||
        normalized.includes("api_key") ||
        normalized.includes("apikey") ||
        normalized.includes("credential");
}
function resolveCommandName(toolId) {
    if (toolId.startsWith("graphify:")) {
        const subcommand = toolId.slice("graphify:".length);
        if (subcommand === "query" ||
            subcommand === "path" ||
            subcommand === "explain") {
            return "graphify";
        }
        return "node";
    }
    if (toolId.startsWith("mempalace:")) {
        return "python";
    }
    const colonIndex = toolId.indexOf(":");
    if (colonIndex >= 0) {
        return toolId.slice(0, colonIndex);
    }
    return toolId;
}
function buildCliArgs(toolId, input, sessionRoot) {
    if (toolId.startsWith("graphify:")) {
        const subcommand = toolId.slice("graphify:".length);
        if (subcommand === "scope_list") {
            return ["scripts/graphify-scope.mjs", "list"];
        }
        if (subcommand === "scope_build") {
            const scopes = input["scopes"] ?? input["scope"] ?? "";
            const args = ["scripts/graphify-scope.mjs", "build"];
            if (scopes.length > 0) {
                args.push("--scopes", scopes);
            }
            if (input["noCluster"] === "true" || input["no_cluster"] === "true") {
                args.push("--no-cluster");
            }
            return args;
        }
        if (subcommand === "merge") {
            const scopes = input["scopes"] ?? "";
            const out = input["out"] ?? ".graphify-tmp/merged-graph.json";
            return ["scripts/graphify-scope.mjs", "merge", "--scopes", scopes, "--out", out];
        }
        if (subcommand === "query") {
            const args = ["query", input["query"] ?? ""];
            appendGraphifyGraphArgs(args, input);
            appendOptionalPair(args, "--budget", input["budget"]);
            appendOptionalPair(args, "--context", input["context"]);
            if (input["dfs"] === "true") {
                args.push("--dfs");
            }
            return args;
        }
        if (subcommand === "path") {
            const source = input["source"] ?? input["from"] ?? "";
            const target = input["target"] ?? input["to"] ?? "";
            const args = ["path", source, target];
            appendGraphifyGraphArgs(args, input);
            return args;
        }
        if (subcommand === "explain") {
            const node = input["node"] ?? input["query"] ?? "";
            const args = ["explain", node];
            appendGraphifyGraphArgs(args, input);
            return args;
        }
        const args = ["scripts/graphify-scope.mjs", subcommand];
        for (const [key, value] of Object.entries(input)) {
            args.push(`--${key}=${value}`);
        }
        return args;
    }
    if (toolId.startsWith("mempalace:")) {
        const subcommand = toolId.slice("mempalace:".length);
        const query = input["query"] ?? "";
        const palace = resolveMemPalacePath(input, sessionRoot) ?? "";
        const args = [
            "-m",
            "mempalace",
            "--palace",
            palace,
            subcommand,
        ];
        if (subcommand === "search") {
            args.push(query);
        }
        for (const key of ["results", "wing", "room", "as_of"]) {
            const value = input[key];
            if (value !== undefined && value.trim().length > 0) {
                args.push(`--${key}=${value}`);
            }
        }
        if (subcommand === "status" && input["json"] === "true") {
            args.push("--json");
        }
        return args;
    }
    return Object.entries(input).map(([key, value]) => `--${key}=${value}`);
}
function appendGraphifyGraphArgs(args, input) {
    const graph = resolveGraphifyGraphPath(input);
    if (graph.length > 0) {
        args.push("--graph", graph);
    }
}
function resolveGraphifyGraphPath(input) {
    const explicitGraph = input["graph"] ?? input["graphPath"] ?? input["graph_path"];
    if (explicitGraph !== undefined && explicitGraph.trim().length > 0) {
        return explicitGraph;
    }
    const scope = input["scope"];
    if (scope !== undefined && scope.trim().length > 0) {
        return `graphify-scopes/${scope}/graphify-out/graph.json`;
    }
    return "";
}
function validateGraphifyCommandInput(toolId, input, sessionRoot) {
    if (!isGraphifyGraphCommand(toolId)) {
        return null;
    }
    const requestedScope = input["scope"];
    if (requestedScope !== undefined && requestedScope.trim().length > 0) {
        const configuredScopes = readConfiguredGraphifyScopes(sessionRoot);
        if (!configuredScopes.includes(requestedScope)) {
            return {
                success: false,
                output: `Graphify scope is not configured: ${requestedScope}. Configured scopes: ${configuredScopes.join(", ") || "none"}.`,
                errorCode: "configuration_missing",
                completedAt: new Date().toISOString(),
            };
        }
    }
    const graph = resolveGraphifyGraphPath(input);
    if (graph.length === 0) {
        return {
            success: false,
            output: buildMissingGraphMessage(sessionRoot),
            errorCode: "configuration_missing",
            completedAt: new Date().toISOString(),
        };
    }
    if (!isPathWithinRoot(graph, sessionRoot)) {
        return {
            success: false,
            output: "Graph path outside session root",
            errorCode: "permission_denied",
            completedAt: new Date().toISOString(),
        };
    }
    if (!existsSync(resolve(sessionRoot, graph))) {
        return {
            success: false,
            output: `Graphify graph not found: ${graph}\n${buildMissingGraphMessage(sessionRoot)}`,
            errorCode: "configuration_missing",
            completedAt: new Date().toISOString(),
        };
    }
    return null;
}
function isGraphifyGraphCommand(toolId) {
    return toolId === "graphify:query" ||
        toolId === "graphify:path" ||
        toolId === "graphify:explain";
}
function buildMissingGraphMessage(sessionRoot) {
    const scopes = listBuiltGraphifyScopes(sessionRoot);
    if (scopes.length === 0) {
        return "No built Graphify graphs found. Use graphify_scope_list for configured scopes, then run graphify_scope_build for the affected scope before graphify_query/path/explain.";
    }
    return `Missing graph/scope. Provide one of these built scopes: ${scopes.join(", ")}. If the needed configured scope is absent from this list, run graphify_scope_build for that scope and retry.`;
}
function listBuiltGraphifyScopes(sessionRoot) {
    const graphifyScopesRoot = resolve(sessionRoot, "graphify-scopes");
    if (!existsSync(graphifyScopesRoot)) {
        return [];
    }
    const configuredScopes = readConfiguredGraphifyScopes(sessionRoot);
    if (configuredScopes.length === 0) {
        return [];
    }
    try {
        const presentScopeNames = new Set(readdirSync(graphifyScopesRoot, { withFileTypes: true })
            .filter((entry) => entry.isDirectory())
            .map((entry) => entry.name));
        return configuredScopes
            .filter((scopeName) => presentScopeNames.has(scopeName))
            .filter((scopeName) => existsSync(resolve(graphifyScopesRoot, scopeName, "graphify-out", "graph.json")))
            .sort();
    }
    catch {
        return [];
    }
}
function readConfiguredGraphifyScopes(sessionRoot) {
    const configPath = resolve(sessionRoot, "graphify-scopes.json");
    if (!existsSync(configPath)) {
        return [];
    }
    try {
        const parsed = JSON.parse(readFileSync(configPath, "utf-8"));
        const scopes = parsed.scopes;
        if (!Array.isArray(scopes)) {
            return [];
        }
        return scopes
            .map((scope) => scope.name)
            .filter((name) => typeof name === "string" && name.trim().length > 0)
            .sort();
    }
    catch {
        return [];
    }
}
function appendOptionalPair(args, flag, value) {
    if (value !== undefined && value.trim().length > 0) {
        args.push(flag, value);
    }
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
function errorToMessage(error) {
    return error instanceof Error ? error.message : "Tool execution failed";
}
function resolveMemPalacePath(input, sessionRoot) {
    const explicitPalace = input["palace"];
    if (explicitPalace !== undefined && explicitPalace.trim().length > 0) {
        return explicitPalace;
    }
    return findProjectMemPalacePath(sessionRoot);
}
function hasCallableMemPalace(input, sessionRoot) {
    return resolveMemPalacePath(input, sessionRoot) !== null;
}
export function hasProjectMemPalace(sessionRoot) {
    return findProjectMemPalacePath(sessionRoot) !== null;
}
function findProjectMemPalacePath(sessionRoot) {
    const localBonniePalace = ".mempalace-local/bonnie-functional-architecture";
    if (existsSync(resolve(sessionRoot, localBonniePalace, "export", "mempalace_drawers.jsonl"))) {
        return localBonniePalace;
    }
    const mempalaceRoot = resolve(sessionRoot, "mempalace");
    if (!existsSync(mempalaceRoot)) {
        return null;
    }
    let palaceNames = [];
    try {
        palaceNames = readdirSync(mempalaceRoot, { withFileTypes: true })
            .filter((entry) => entry.isDirectory())
            .map((entry) => entry.name)
            .sort();
    }
    catch {
        return null;
    }
    for (const palaceName of palaceNames) {
        if (palaceName === BONNIE_MEMORY_PALACE && !isBonnieProjectRoot(sessionRoot)) {
            continue;
        }
        if (existsSync(resolve(mempalaceRoot, palaceName, "export", "mempalace_drawers.jsonl"))) {
            return `mempalace/${palaceName}`;
        }
    }
    return null;
}
function isBonnieProjectRoot(sessionRoot) {
    return existsSync(resolve(sessionRoot, "packages", "acp-harness")) &&
        existsSync(resolve(sessionRoot, "apps", "bonnie"));
}
function parseMcpToolId(toolId) {
    const parts = toolId.split(":");
    if (parts.length >= 3 && parts[0] === "mcp") {
        return {
            serverId: parts[1],
            toolName: parts.slice(2).join(":"),
        };
    }
    return {
        serverId: parts.length >= 2 ? parts[1] : toolId,
        toolName: parts.length >= 3 ? parts.slice(2).join(":") : "default",
    };
}
function buildAndLogResult(logSink, request, inputSummary, success, output, errorCode, completedAt) {
    const result = {
        success,
        output,
        errorCode,
        completedAt,
    };
    logToolReceipt(logSink, request, inputSummary, result);
    return result;
}
function logToolReceipt(logSink, request, inputSummary, result) {
    const receipt = createToolCallReceipt(request.sessionId, request.turnId, request.toolId, inputSummary, result, RECEIPT_VERSION);
    logSink.logToolCall(receipt);
}
//# sourceMappingURL=tool-router.js.map