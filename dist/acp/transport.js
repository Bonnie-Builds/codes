import { AgentSideConnection, RequestError, } from "@agentclientprotocol/sdk";
import { CLIENT_METHODS, } from "@agentclientprotocol/sdk/dist/schema/index.js";
import { z } from "zod";
import { createAcpAdapter } from "./adapter.js";
import { buildInvalidRequestError, buildJsonRpcError, buildMethodNotFoundError, } from "./errors.js";
import { buildSafeHarnessError } from "../safe-error/error-mapping.js";
const permissionDecisionRequestSchema = z.object({
    sessionId: z.string(),
    toolCallId: z.string(),
    outcome: z.enum(["allowed", "denied"]),
});
const unsafeSdkLogPrefixes = new Set([
    "Error handling request",
    "Error handling notification",
    "Unexpected error during message processing:",
    "Invalid message",
    "Failed to parse JSON message:",
]);
export function createAcpStdioTransport(options = {}) {
    const adapter = createAcpAdapter({ worktreeRoot: options.worktreeRoot });
    const safeStream = createSafeStdioStream();
    let running = true;
    let shutdownPromise = null;
    let connection = null;
    let restoreConsoleError = null;
    function toRequestError(error) {
        const safeError = buildSafeHarnessError(error, "acp-transport");
        const rpcError = buildJsonRpcError(null, safeError);
        return new RequestError(rpcError.code, rpcError.message, rpcError.data);
    }
    function buildAgent(conn) {
        return {
            async initialize(params) {
                try {
                    return await adapter.handleInitialize(params);
                }
                catch (error) {
                    throw toRequestError(error);
                }
            },
            async authenticate(params) {
                try {
                    return await adapter.handleAuthenticate(params);
                }
                catch (error) {
                    throw toRequestError(error);
                }
            },
            async newSession(params) {
                try {
                    return await adapter.handleNewSession(params);
                }
                catch (error) {
                    throw toRequestError(error);
                }
            },
            async prompt(params) {
                try {
                    return await adapter.handlePrompt(params, async (update) => {
                        await conn.sessionUpdate(update);
                    });
                }
                catch (error) {
                    throw toRequestError(error);
                }
            },
            async cancel(params) {
                try {
                    await adapter.handleCancel(params);
                }
                catch (error) {
                    throw toRequestError(error);
                }
            },
            async setSessionMode(params) {
                try {
                    return await adapter.handleSetSessionMode(params);
                }
                catch (error) {
                    throw toRequestError(error);
                }
            },
            async setSessionConfigOption(params) {
                try {
                    return await adapter.handleSetSessionConfigOption(params);
                }
                catch (error) {
                    throw toRequestError(error);
                }
            },
            async extMethod(method, params) {
                if (method !== CLIENT_METHODS.session_request_permission) {
                    const error = buildMethodNotFoundError(null, method);
                    throw new RequestError(error.code, error.message, error.data);
                }
                try {
                    const permissionParams = permissionDecisionRequestSchema.parse(params);
                    await adapter.handleRequestPermission(permissionParams.sessionId, {
                        toolCallId: permissionParams.toolCallId,
                        outcome: permissionParams.outcome,
                    });
                    return {};
                }
                catch (error) {
                    throw toRequestError(error);
                }
            },
        };
    }
    async function start() {
        restoreConsoleError = suppressUnsafeSdkConsoleErrors();
        connection = new AgentSideConnection(buildAgent, safeStream.stream);
        const onTerminate = () => {
            shutdown().catch(() => { });
        };
        process.on("SIGTERM", onTerminate);
        process.on("SIGINT", onTerminate);
        try {
            await connection.closed;
        }
        finally {
            process.off("SIGTERM", onTerminate);
            process.off("SIGINT", onTerminate);
            await shutdown();
        }
    }
    async function sendSessionUpdate(update) {
        if (!running || connection === null) {
            return;
        }
        await connection.sessionUpdate(update);
    }
    async function shutdown() {
        if (shutdownPromise !== null) {
            await shutdownPromise;
            return;
        }
        shutdownPromise = (async () => {
            running = false;
            safeStream.close();
            await adapter.shutdown();
            if (restoreConsoleError !== null) {
                restoreConsoleError();
                restoreConsoleError = null;
            }
        })();
        await shutdownPromise;
    }
    return {
        start,
        sendSessionUpdate,
        shutdown,
    };
}
function createSafeStdioStream() {
    let closed = false;
    let readableController = null;
    function writeJson(message) {
        if (closed) {
            return;
        }
        process.stdout.write(`${JSON.stringify(message)}\n`);
    }
    function writeErrorResponse(id, error) {
        const response = {
            jsonrpc: "2.0",
            id,
            error,
        };
        writeJson(response);
    }
    function enqueueMessage(message) {
        if (closed || readableController === null) {
            return;
        }
        readableController.enqueue(message);
    }
    function handleLine(line) {
        const trimmed = line.trim();
        if (trimmed.length === 0) {
            return;
        }
        const parsed = parseJsonObject(trimmed);
        if (parsed === null) {
            return;
        }
        const id = readJsonRpcId(parsed);
        if (parsed["jsonrpc"] !== "2.0") {
            if (id !== undefined) {
                writeErrorResponse(id, buildInvalidRequestError());
            }
            return;
        }
        if (!isSdkMessageShape(parsed)) {
            if (id !== undefined) {
                writeErrorResponse(id, buildInvalidRequestError());
            }
            return;
        }
        enqueueMessage(parsed);
    }
    async function readProcessInput() {
        let buffer = "";
        try {
            for await (const chunk of process.stdin) {
                if (closed) {
                    break;
                }
                buffer += chunk.toString();
                const lines = buffer.split("\n");
                buffer = lines.pop() ?? "";
                for (const line of lines) {
                    handleLine(line);
                }
            }
            if (!closed && buffer.trim().length > 0) {
                handleLine(buffer);
            }
        }
        finally {
            if (!closed) {
                readableController?.close();
            }
        }
    }
    const readable = new ReadableStream({
        start(controller) {
            readableController = controller;
            void readProcessInput();
        },
        cancel() {
            closed = true;
        },
    });
    const writable = new WritableStream({
        write(message) {
            writeJson(message);
        },
    });
    return {
        stream: { readable, writable },
        close() {
            closed = true;
        },
    };
}
function parseJsonObject(raw) {
    try {
        const parsed = JSON.parse(raw);
        if (parsed === null || Array.isArray(parsed) || typeof parsed !== "object") {
            return null;
        }
        if (parsed["jsonrpc"] !== "2.0") {
            return parsed;
        }
        return parsed;
    }
    catch {
        return null;
    }
}
function readJsonRpcId(message) {
    if (!("id" in message)) {
        return undefined;
    }
    const id = message["id"];
    if (typeof id === "string" || typeof id === "number" || id === null) {
        return id;
    }
    return undefined;
}
function isSdkMessageShape(message) {
    const hasMethod = typeof message["method"] === "string";
    const hasId = "id" in message;
    return hasMethod || hasId;
}
function suppressUnsafeSdkConsoleErrors() {
    const originalConsoleError = console.error;
    console.error = (...args) => {
        const first = args[0];
        if (typeof first === "string" && unsafeSdkLogPrefixes.has(first)) {
            return;
        }
        originalConsoleError(...args);
    };
    return () => {
        console.error = originalConsoleError;
    };
}
//# sourceMappingURL=transport.js.map