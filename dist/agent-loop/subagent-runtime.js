import { redactString } from "../safe-error/redaction.js";
import { NON_PERSISTED_MARKER, SESSION_SCOPED_MARKER, } from "../safe-error/context-markers.js";
import { createChildRunRegistry } from "./child-run-registry.js";
import { buildHookPayload, createHookRegistry } from "./hook-registry.js";
const DEFAULT_MAX_RESULT_CHARS = 16_000;
const SUBAGENT_ID_PATTERN = /^[a-z][a-z0-9-]{0,63}$/;
export function createSubagentRuntime(options) {
    const hookRegistry = options.hookRegistry ?? createHookRegistry();
    const childRunRegistry = options.childRunRegistry ?? createChildRunRegistry();
    const maxResultChars = normalizeMaxResultChars(options.maxResultChars);
    const agentMap = new Map();
    for (const agent of options.manifest.agents) {
        agentMap.set(agent.id, agent);
    }
    function authorizeLaunch(request) {
        if (!SUBAGENT_ID_PATTERN.test(request.targetAgentId)) {
            return deny("permission_denied", "Subagent target id is malformed.");
        }
        if (request.depth > 0) {
            return deny("permission_denied", "Nested subagent delegation is not available in v1.");
        }
        if (request.worktreeRoot !== options.manifest.worktreeRoot) {
            return deny("permission_denied", "Subagent launch must stay within the active session worktree.");
        }
        const parent = agentMap.get(request.parentAgentId);
        if (parent === undefined) {
            return deny("configuration_missing", "Parent agent is not declared in the manifest.");
        }
        if (!parent.subagentIds.includes(request.targetAgentId)) {
            return deny("permission_denied", "Parent agent has not declared this subagent target.");
        }
        const target = agentMap.get(request.targetAgentId);
        if (target === undefined) {
            return deny("configuration_missing", "Subagent target is not declared in the manifest.");
        }
        if (target.role === "primary") {
            return deny("permission_denied", "Delegation target must be a subagent or specialist.");
        }
        return { allowed: true };
    }
    async function launch(request, parentSignal) {
        const authorization = authorizeLaunch(request);
        if (!authorization.allowed) {
            return buildResult(request.targetAgentId, "denied", authorization.message ?? "Subagent launch denied.", {}, { errorCode: authorization.errorCode ?? "permission_denied" }, false, maxResultChars);
        }
        const target = agentMap.get(request.targetAgentId);
        if (target === undefined) {
            return buildResult(request.targetAgentId, "denied", "Subagent target is not declared in the manifest.", {}, { errorCode: "configuration_missing" }, false, maxResultChars);
        }
        const registeredChild = childRunRegistry.registerChildRun({
            parentTurnId: request.parentTurnId,
            targetAgentId: request.targetAgentId,
            parentSignal,
        });
        const startHooks = await hookRegistry.run(buildHookPayload({
            event: "subagent-start",
            sessionId: request.sessionId,
            turnId: request.parentTurnId,
            agentId: request.parentAgentId,
            targetAgentId: request.targetAgentId,
            details: { childRunId: registeredChild.record.childRunId },
        }), registeredChild.record.abortController.signal);
        if (startHooks.blocked) {
            registeredChild.cleanup();
            return buildResult(request.targetAgentId, "error", "Subagent start hook failed.", {}, startHooks.diagnostics, false, maxResultChars);
        }
        try {
            if (registeredChild.record.abortController.signal.aborted) {
                return buildResult(request.targetAgentId, "cancelled", "Subagent run cancelled.", {}, {}, false, maxResultChars);
            }
            const payload = {
                parentSessionId: request.sessionId,
                parentTurnId: request.parentTurnId,
                parentAgentId: request.parentAgentId,
                targetAgentId: request.targetAgentId,
                task: redactString(request.task),
                scopedContext: redactScopedContext(request.scopedContext),
                worktreeRoot: request.worktreeRoot,
                requestedAt: request.requestedAt,
            };
            const output = await options.executor({
                childRunId: registeredChild.record.childRunId,
                payload,
                targetAgent: target,
            }, registeredChild.record.abortController.signal);
            const result = buildResult(request.targetAgentId, "completed", output.summary, output.artifacts ?? {}, {
                ...startHooks.diagnostics,
                ...(output.diagnostics ?? {}),
            }, false, maxResultChars);
            await hookRegistry.run(buildHookPayload({
                event: "subagent-complete",
                sessionId: request.sessionId,
                turnId: request.parentTurnId,
                agentId: request.parentAgentId,
                targetAgentId: request.targetAgentId,
                status: result.status,
                summary: result.summary,
                details: { childRunId: registeredChild.record.childRunId },
            }), registeredChild.record.abortController.signal);
            return result;
        }
        catch {
            const result = buildResult(request.targetAgentId, registeredChild.record.abortController.signal.aborted ? "cancelled" : "error", registeredChild.record.abortController.signal.aborted
                ? "Subagent run cancelled."
                : "Subagent run failed.", {}, { errorCode: registeredChild.record.abortController.signal.aborted ? "cancelled" : "tool_failed" }, false, maxResultChars);
            await hookRegistry.run(buildHookPayload({
                event: "subagent-error",
                sessionId: request.sessionId,
                turnId: request.parentTurnId,
                agentId: request.parentAgentId,
                targetAgentId: request.targetAgentId,
                status: result.status,
                summary: result.summary,
                details: { childRunId: registeredChild.record.childRunId },
            }), registeredChild.record.abortController.signal);
            return result;
        }
        finally {
            registeredChild.cleanup();
        }
    }
    return {
        authorizeLaunch,
        launch,
        getActiveChildRunCount: childRunRegistry.getActiveChildRunCount,
    };
}
function deny(errorCode, message) {
    return { allowed: false, errorCode, message };
}
function buildResult(targetAgentId, status, summary, artifacts, diagnostics, forceTruncated, maxResultChars) {
    const boundedSummary = boundString(redactString(summary), maxResultChars);
    const boundedArtifacts = boundRecord(artifacts, maxResultChars);
    const boundedDiagnostics = boundRecord(diagnostics, maxResultChars);
    const totalLength = boundedSummary.value.length + recordLength(boundedArtifacts.value) + recordLength(boundedDiagnostics.value);
    return {
        targetAgentId: redactString(targetAgentId),
        status,
        summary: boundedSummary.value,
        artifacts: boundedArtifacts.value,
        diagnostics: boundedDiagnostics.value,
        truncated: forceTruncated || boundedSummary.truncated || boundedArtifacts.truncated || boundedDiagnostics.truncated || totalLength > maxResultChars,
        completedAt: new Date().toISOString(),
    };
}
function redactScopedContext(context) {
    const safeContext = {};
    for (const [key, value] of Object.entries(context)) {
        if (key === NON_PERSISTED_MARKER || key === SESSION_SCOPED_MARKER) {
            continue;
        }
        safeContext[redactString(key)] = redactString(value);
    }
    return safeContext;
}
function boundRecord(record, maxChars) {
    const output = {};
    let remaining = maxChars;
    let truncated = false;
    for (const [key, value] of Object.entries(record)) {
        if (remaining <= 0) {
            truncated = true;
            break;
        }
        const safeKey = boundString(redactString(key), Math.min(remaining, 256));
        remaining -= safeKey.value.length;
        const safeValue = boundString(redactString(value), remaining);
        remaining -= safeValue.value.length;
        output[safeKey.value] = safeValue.value;
        truncated = truncated || safeKey.truncated || safeValue.truncated;
    }
    return { value: output, truncated };
}
function boundString(value, maxChars) {
    if (value.length <= maxChars) {
        return { value, truncated: false };
    }
    if (maxChars <= 16) {
        return { value: value.slice(0, Math.max(0, maxChars)), truncated: true };
    }
    return { value: `${value.slice(0, maxChars - 15)}...[truncated]`, truncated: true };
}
function recordLength(record) {
    let length = 0;
    for (const [key, value] of Object.entries(record)) {
        length += key.length + value.length;
    }
    return length;
}
function normalizeMaxResultChars(value) {
    if (value === undefined || !Number.isFinite(value) || value < 1024) {
        return DEFAULT_MAX_RESULT_CHARS;
    }
    return Math.floor(value);
}
//# sourceMappingURL=subagent-runtime.js.map