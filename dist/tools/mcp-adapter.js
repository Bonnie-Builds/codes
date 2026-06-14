import { spawn } from "node:child_process";
import { redactString } from "../safe-error/redaction.js";
import { buildSafeHarnessError } from "../safe-error/error-mapping.js";
const MCP_STARTUP_TIMEOUT_MS = 15_000;
const MCP_CALL_TIMEOUT_MS = 60_000;
const MCP_OUTPUT_CAP = 1_048_576;
export function createMcpAdapter() {
    return {
        async executeToolCall(toolName, toolArgs, server, sessionRoot, signal) {
            if (signal.aborted) {
                return buildMcpResult(false, "", "cancelled");
            }
            const env = { ...process.env };
            for (const envKey of server.requiredEnv) {
                const value = process.env[envKey];
                if (value === undefined || value === "") {
                    return buildMcpResult(false, `Required environment variable '${envKey}' is not set for MCP server '${server.name}'`, "configuration_missing");
                }
                env[envKey] = value;
            }
            let childProcess;
            try {
                childProcess = spawn(server.command, server.args, {
                    cwd: sessionRoot,
                    stdio: ["pipe", "pipe", "pipe"],
                    env,
                });
            }
            catch (spawnError) {
                const message = spawnError instanceof Error
                    ? spawnError.message
                    : `Failed to launch MCP server '${server.name}'`;
                return buildMcpResult(false, message, "configuration_missing");
            }
            let killed = false;
            const spawnErrorPromise = new Promise((_resolve, rejectError) => {
                childProcess.on("error", (err) => {
                    rejectError(err);
                });
            });
            const onAbort = () => {
                if (!killed) {
                    killed = true;
                    childProcess.kill("SIGTERM");
                    setTimeout(() => {
                        if (!childProcess.killed) {
                            childProcess.kill("SIGKILL");
                        }
                    }, 3000);
                }
            };
            signal.addEventListener("abort", onAbort, { once: true });
            try {
                const initRequest = {
                    jsonrpc: "2.0",
                    id: 1,
                    method: "initialize",
                    params: {
                        protocolVersion: "2024-11-05",
                        capabilities: "{}",
                        clientInfo: JSON.stringify({
                            name: "bonnie-acp-harness",
                            version: "0.1.0",
                        }),
                    },
                };
                await Promise.race([
                    (async () => {
                        await sendJsonRpcRequest(childProcess, initRequest);
                    })(),
                    spawnErrorPromise,
                ]);
                const initResponse = await readJsonRpcResponse(childProcess, MCP_STARTUP_TIMEOUT_MS, signal);
                if (!isSuccessResponse(initResponse)) {
                    return buildMcpResult(false, `MCP server '${server.name}' initialization failed: ${getErrorDetail(initResponse)}`, "tool_failed");
                }
                const callRequest = {
                    jsonrpc: "2.0",
                    id: 2,
                    method: "tools/call",
                    params: {
                        name: toolName,
                        arguments: JSON.stringify(toolArgs),
                    },
                };
                await sendJsonRpcRequest(childProcess, callRequest);
                const callResponse = await readJsonRpcResponse(childProcess, MCP_CALL_TIMEOUT_MS, signal);
                if (isSuccessResponse(callResponse)) {
                    const output = JSON.stringify(callResponse.result);
                    const capped = output.length > MCP_OUTPUT_CAP
                        ? output.slice(0, MCP_OUTPUT_CAP) + "\n[OUTPUT TRUNCATED]"
                        : output;
                    return buildMcpResult(true, capped, undefined);
                }
                const errorDetail = getErrorDetail(callResponse);
                const redactedError = redactString(errorDetail);
                return buildMcpResult(false, redactedError, "tool_failed");
            }
            catch (error) {
                const safeError = buildSafeHarnessError(error, "mcp-adapter");
                return buildMcpResult(false, safeError.summary.message, safeError.code);
            }
            finally {
                signal.removeEventListener("abort", onAbort);
                if (!killed) {
                    childProcess.kill("SIGTERM");
                    setTimeout(() => {
                        if (!childProcess.killed) {
                            childProcess.kill("SIGKILL");
                        }
                    }, 3000);
                }
            }
        },
    };
}
async function sendJsonRpcRequest(childProcess, request) {
    const stdin = childProcess.stdin;
    if (stdin === null) {
        throw new Error("MCP server stdin is not available");
    }
    const payload = JSON.stringify(request) + "\n";
    return new Promise((resolveSend, rejectSend) => {
        stdin.write(payload, (err) => {
            if (err) {
                rejectSend(err);
            }
            else {
                resolveSend();
            }
        });
    });
}
async function readJsonRpcResponse(childProcess, timeoutMs, signal) {
    const stdout = childProcess.stdout;
    if (stdout === null) {
        throw new Error("MCP server stdout is not available");
    }
    return new Promise((resolveRead, rejectRead) => {
        let buffer = "";
        let timeout = null;
        let settled = false;
        const cleanup = () => {
            if (timeout !== null) {
                clearTimeout(timeout);
                timeout = null;
            }
            stdout.removeListener("data", onData);
            signal.removeEventListener("abort", onAbort);
        };
        const settle = (result) => {
            if (settled)
                return;
            settled = true;
            cleanup();
            if (result instanceof Error) {
                rejectRead(result);
            }
            else {
                resolveRead(result);
            }
        };
        const onData = (chunk) => {
            buffer += chunk.toString("utf-8");
            const newlineIndex = buffer.indexOf("\n");
            if (newlineIndex >= 0) {
                const line = buffer.slice(0, newlineIndex).trim();
                if (line.length > 0) {
                    try {
                        const parsed = JSON.parse(line);
                        settle(parsed);
                    }
                    catch {
                        settle(new Error(`Failed to parse MCP response: ${redactString(line.slice(0, 200))}`));
                    }
                }
            }
        };
        const onAbort = () => {
            settle(new Error("Operation cancelled"));
        };
        timeout = setTimeout(() => {
            settle(new Error("MCP server response timed out"));
        }, timeoutMs);
        stdout.on("data", onData);
        signal.addEventListener("abort", onAbort, { once: true });
    });
}
function isSuccessResponse(response) {
    return ("result" in response &&
        response.result !== undefined &&
        !("error" in response));
}
function getErrorDetail(response) {
    if ("error" in response && response.error) {
        return response.error.message;
    }
    return "Unknown MCP error";
}
function buildMcpResult(success, output, errorCode) {
    return {
        success,
        output,
        exitCode: success ? 0 : 1,
        errorCode,
        completedAt: new Date().toISOString(),
    };
}
//# sourceMappingURL=mcp-adapter.js.map