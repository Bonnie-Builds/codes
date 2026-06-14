import { redactString } from "../safe-error/redaction.js";
import { stripContextMarkers } from "../safe-error/context-markers.js";
const BLOCKING_EVENTS = new Set([
    "pre-turn",
    "pre-tool",
    "subagent-start",
]);
export function createHookRegistry() {
    const handlers = new Map();
    function register(event, handler) {
        const existing = handlers.get(event) ?? [];
        existing.push(handler);
        handlers.set(event, existing);
    }
    async function run(event, signal) {
        const registeredHandlers = handlers.get(event.event) ?? [];
        const safeEvent = redactHookPayload(event);
        const diagnostics = {};
        for (const [index, handler] of registeredHandlers.entries()) {
            if (signal.aborted) {
                return {
                    blocked: true,
                    diagnostics: {
                        ...diagnostics,
                        [`hook_${String(index)}_status`]: "cancelled",
                    },
                };
            }
            try {
                await handler(safeEvent, signal);
            }
            catch {
                const key = `hook_${String(index)}_error`;
                diagnostics[key] = "Hook execution failed";
                if (BLOCKING_EVENTS.has(event.event)) {
                    return { blocked: true, diagnostics };
                }
            }
        }
        return { blocked: false, diagnostics };
    }
    function getRegisteredEventCount(event) {
        return handlers.get(event)?.length ?? 0;
    }
    return {
        register,
        run,
        getRegisteredEventCount,
    };
}
export function buildHookPayload(input) {
    return redactHookPayload({
        event: input.event,
        sessionId: input.sessionId,
        turnId: input.turnId,
        agentId: input.agentId,
        targetAgentId: input.targetAgentId,
        toolId: input.toolId,
        status: input.status,
        summary: input.summary,
        details: input.details ?? {},
        emittedAt: new Date().toISOString(),
    });
}
export function redactHookPayload(payload) {
    return {
        event: payload.event,
        sessionId: redactString(payload.sessionId),
        turnId: payload.turnId === undefined ? undefined : redactString(payload.turnId),
        agentId: payload.agentId === undefined ? undefined : redactString(payload.agentId),
        targetAgentId: payload.targetAgentId === undefined ? undefined : redactString(payload.targetAgentId),
        toolId: payload.toolId === undefined ? undefined : redactString(payload.toolId),
        status: payload.status === undefined ? undefined : redactString(payload.status),
        summary: payload.summary === undefined ? undefined : redactString(payload.summary),
        details: redactDetails(payload.details),
        emittedAt: payload.emittedAt,
    };
}
function redactDetails(details) {
    const stripped = stripContextMarkers(details);
    const safeDetails = {};
    for (const [key, value] of Object.entries(stripped)) {
        if (typeof value === "string") {
            safeDetails[redactString(key)] = redactString(value);
        }
    }
    return safeDetails;
}
//# sourceMappingURL=hook-registry.js.map