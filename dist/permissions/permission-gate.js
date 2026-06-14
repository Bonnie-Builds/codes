import { buildPermissionReceipt } from "../dto/index.js";
import { redactString } from "../safe-error/redaction.js";
const RECEIPT_VERSION = 1;
const DECIDED_BY_HARNESS = "harness";
function buildDenial(request, reason) {
    return {
        sessionId: request.sessionId,
        turnId: request.turnId,
        requestId: `bonnie:perm:${request.toolId}`,
        outcome: "denied",
        reason,
        decidedBy: DECIDED_BY_HARNESS,
        decidedAt: new Date().toISOString(),
    };
}
function buildAllowance(request) {
    return {
        sessionId: request.sessionId,
        turnId: request.turnId,
        requestId: `bonnie:perm:${request.toolId}`,
        outcome: "allowed",
        decidedBy: DECIDED_BY_HARNESS,
        decidedAt: new Date().toISOString(),
    };
}
export function createPermissionGate(policy, logSink) {
    return {
        async checkPermission(request, signal) {
            let outcome;
            let reason;
            try {
                if (signal.aborted) {
                    outcome = "denied";
                    reason = "Operation cancelled before permission check";
                }
                else {
                    const permClass = request.permissionClass;
                    const autoAllowed = policy.canAutoAllow(permClass);
                    if (autoAllowed) {
                        outcome = "allowed";
                        reason = undefined;
                    }
                    else {
                        outcome = "denied";
                        reason =
                            `Permission class '${request.permissionClass}' requires explicit client permission`;
                    }
                }
            }
            catch (_error) {
                outcome = "denied";
                reason = "Permission check failed due to an internal error";
            }
            const decision = outcome === "allowed"
                ? buildAllowance(request)
                : buildDenial(request, reason ?? "Denied by permission policy");
            const safeActionSummary = redactString(request.actionSummary);
            const receipt = buildPermissionReceipt(request.sessionId, request.turnId, request.toolId, safeActionSummary, decision.outcome, decision.reason, decision.decidedBy, RECEIPT_VERSION);
            logSink.logPermission(receipt);
            return decision;
        },
    };
}
//# sourceMappingURL=permission-gate.js.map