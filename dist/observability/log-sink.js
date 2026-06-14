import { buildToolCallReceipt as phase1BuildToolCallReceipt } from "../dto/tool.js";
import { buildPermissionReceipt as phase1BuildPermissionReceipt } from "../dto/permission.js";
import { buildModelCallReceipt as phase1BuildModelCallReceipt } from "../dto/model.js";
import { redactAndSerialize } from "../safe-error/redaction.js";
import { assertNotPersisted, assertNotSessionScoped } from "../safe-error/context-markers.js";
const DEFAULT_CONFIG = {
    destination: "stdout",
    level: "info",
    format: "json",
};
const LEVEL_PRIORITY = {
    debug: 0,
    info: 1,
    warn: 2,
    error: 3,
};
export function createLogSink(config) {
    const resolvedConfig = { ...DEFAULT_CONFIG, ...config };
    return {
        logToolCall(receipt) {
            writeEntry(resolvedConfig, {
                type: "tool_call",
                timestamp: receipt.loggedAt,
                payload: receipt,
            });
        },
        logPermission(receipt) {
            writeEntry(resolvedConfig, {
                type: "permission",
                timestamp: receipt.loggedAt,
                payload: receipt,
            });
        },
        logModelCall(receipt) {
            writeEntry(resolvedConfig, {
                type: "model_call",
                timestamp: receipt.loggedAt,
                payload: receipt,
            });
        },
        logLifecycle(event) {
            writeEntry(resolvedConfig, {
                type: "lifecycle",
                timestamp: event.timestamp,
                payload: event,
            });
        },
        logError(error) {
            writeEntry(resolvedConfig, {
                type: "error",
                timestamp: error.timestamp,
                payload: error,
            }, "error");
        },
        logDebug(message, data) {
            writeEntry(resolvedConfig, {
                type: "debug",
                timestamp: new Date().toISOString(),
                payload: { message, ...(data ?? {}) },
            }, "debug");
        },
    };
}
function writeEntry(config, entry, level = "info") {
    if (LEVEL_PRIORITY[level] < LEVEL_PRIORITY[config.level]) {
        return;
    }
    const serialized = redactAndSerialize(entry);
    if (config.destination === "stdout") {
        process.stdout.write(serialized + "\n");
    }
}
export function createToolCallReceipt(sessionId, turnId, toolId, inputSummary, result, version) {
    return phase1BuildToolCallReceipt(sessionId, turnId, toolId, inputSummary, result, version);
}
export function createPermissionReceipt(sessionId, turnId, toolId, actionSummary, outcome, reason, decidedBy, version) {
    return phase1BuildPermissionReceipt(sessionId, turnId, toolId, actionSummary, outcome, reason, decidedBy, version);
}
export function createModelCallReceipt(sessionId, turnId, providerId, modelId, reasoningClass, routingReason, success, resultSummary, version, overrideSource, errorCode) {
    return phase1BuildModelCallReceipt(sessionId, turnId, providerId, modelId, reasoningClass, routingReason, success, resultSummary, version, overrideSource, errorCode);
}
export function assertSafeForAcpOutput(obj) {
    assertNotPersisted(obj);
    assertNotSessionScoped(obj);
}
//# sourceMappingURL=log-sink.js.map