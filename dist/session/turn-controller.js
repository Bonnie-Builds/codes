import { buildSafeHarnessError } from "../safe-error/error-mapping.js";
export function createTurnController(sessionId, agentId, modelId, logSink, toolRouter, modelRouter, permissionGate) {
    let activeTurn = null;
    let abortController = null;
    let turnCounter = 0;
    let internalContext = null;
    function ensureActiveTurn() {
        if (activeTurn === null || abortController === null) {
            throw new Error("No active turn — call startTurn first");
        }
        return { turn: activeTurn, signal: abortController.signal };
    }
    function emitLifecycle(eventKind, turnId, details) {
        const event = {
            event: eventKind,
            sessionId,
            turnId,
            timestamp: new Date().toISOString(),
            details,
        };
        logSink.logLifecycle(event);
    }
    function buildTurn(turnSessionId, turnAgentId, turnModelId, status) {
        return {
            turnId: `${turnSessionId}:turn:${++turnCounter}`,
            sessionId: turnSessionId,
            status,
            agentId: turnAgentId,
            modelId: turnModelId,
            startedAt: new Date().toISOString(),
            endedAt: status !== "active" ? new Date().toISOString() : null,
            stopReason: null,
            cancellationRequested: false,
            version: 1,
        };
    }
    function startTurn(request, context) {
        if (activeTurn !== null && activeTurn.status === "active") {
            throw new Error(`Cannot start a new turn: turn '${activeTurn.turnId}' is still active. ` +
                "Invariant 3: at most one active turn per session.");
        }
        const resolvedAgentId = request.agentId ?? agentId;
        const resolvedModelId = request.modelId ?? modelId;
        abortController = new AbortController();
        activeTurn = buildTurn(sessionId, resolvedAgentId, resolvedModelId, "active");
        internalContext = context;
        const promptPreview = summarizePrompt(request.messages);
        emitLifecycle("turn_started", activeTurn.turnId, {
            agentId: resolvedAgentId,
            modelId: resolvedModelId,
            messageCount: String(request.messages.length),
            promptPreview,
        });
        logSink.logDebug("Turn started", {
            turnId: activeTurn.turnId,
            sessionId,
            agentId: resolvedAgentId,
        });
        return activeTurn;
    }
    function cancelTurn(reason) {
        if (activeTurn === null || abortController === null) {
            return;
        }
        activeTurn.cancellationRequested = true;
        activeTurn.status = "cancelled";
        activeTurn.endedAt = new Date().toISOString();
        activeTurn.stopReason = reason ?? "Turn cancelled by request";
        abortController.abort();
        emitLifecycle("turn_cancelled", activeTurn.turnId, {
            reason: activeTurn.stopReason,
        });
        logSink.logDebug("Turn cancelled", {
            turnId: activeTurn.turnId,
            reason: activeTurn.stopReason,
        });
        internalContext = null;
    }
    function completeTurn(stopReason) {
        if (activeTurn === null) {
            return;
        }
        activeTurn.status = "completed";
        activeTurn.endedAt = new Date().toISOString();
        activeTurn.stopReason = stopReason;
        emitLifecycle("turn_completed", activeTurn.turnId, {
            stopReason,
        });
        logSink.logDebug("Turn completed", {
            turnId: activeTurn.turnId,
            stopReason,
        });
        internalContext = null;
        if (abortController) {
            abortController = null;
        }
    }
    function errorTurn(error) {
        if (activeTurn === null) {
            return;
        }
        const safeError = buildSafeHarnessError(error, "turn-controller");
        activeTurn.status = "error";
        activeTurn.endedAt = new Date().toISOString();
        activeTurn.stopReason = safeError.summary.message;
        if (abortController && !activeTurn.cancellationRequested) {
            abortController.abort();
        }
        emitLifecycle("turn_error", activeTurn.turnId, {
            errorCode: safeError.code,
            errorMessage: safeError.summary.message,
        });
        logSink.logError(safeError);
        internalContext = null;
        if (abortController) {
            abortController = null;
        }
    }
    function getActiveTurn() {
        return activeTurn;
    }
    function getAbortSignal() {
        return abortController?.signal;
    }
    async function executeToolCallResult(toolId, input) {
        const { turn, signal } = ensureActiveTurn();
        if (signal.aborted) {
            throw new Error("Turn has been cancelled");
        }
        const request = {
            sessionId,
            turnId: turn.turnId,
            toolId,
            agentId: turn.agentId,
            input,
            requestedAt: new Date().toISOString(),
        };
        return await toolRouter.executeTool(request, signal);
    }
    async function executeToolCall(toolId, input) {
        const result = await executeToolCallResult(toolId, input);
        if (!result.success) {
            throw new Error(result.output);
        }
        return result.output;
    }
    async function executeModelCall(messages, reasoningClass, tools) {
        const { turn, signal } = ensureActiveTurn();
        if (signal.aborted) {
            throw new Error("Turn has been cancelled");
        }
        const routeRequest = {
            sessionId,
            turnId: turn.turnId,
            agentId: turn.agentId,
            reasoningClass,
            purpose: "turn_inference",
            requestedAt: new Date().toISOString(),
        };
        const decision = await modelRouter.routeModel(routeRequest, signal);
        return modelRouter.executeModel(decision, messages, signal, tools);
    }
    async function checkToolPermission(toolId, toolName, actionSummary, permissionClass) {
        const { turn, signal } = ensureActiveTurn();
        const permissionRequest = {
            sessionId,
            turnId: turn.turnId,
            toolId,
            toolName,
            actionSummary,
            permissionClass,
            requestedAt: new Date().toISOString(),
        };
        const decision = await permissionGate.checkPermission(permissionRequest, signal);
        return decision.outcome === "allowed";
    }
    return {
        startTurn,
        cancelTurn,
        completeTurn,
        errorTurn,
        getActiveTurn,
        getAbortSignal,
        executeToolCall,
        executeToolCallResult,
        executeModelCall,
        checkToolPermission,
    };
}
function summarizePrompt(messages) {
    if (messages.length === 0) {
        return "(empty prompt)";
    }
    const roleCounts = {};
    for (const msg of messages) {
        const role = msg.role;
        roleCounts[role] = (roleCounts[role] ?? 0) + 1;
    }
    const parts = Object.entries(roleCounts)
        .map(([role, count]) => `${role}:${count}`)
        .join(", ");
    return `${messages.length} messages (${parts})`;
}
//# sourceMappingURL=turn-controller.js.map