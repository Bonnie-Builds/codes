import { z } from "zod";
import { createReceiptId } from "./ids.js";
export const permissionRequestSchema = z.object({
    sessionId: z.string(),
    turnId: z.string(),
    toolId: z.string(),
    toolName: z.string(),
    actionSummary: z.string(),
    permissionClass: z.string(),
    requestedAt: z.string(),
});
export const permissionOutcomeSchema = z.enum(["allowed", "denied", "error"]);
export const permissionDecisionSchema = z.object({
    sessionId: z.string(),
    turnId: z.string(),
    requestId: z.string(),
    outcome: permissionOutcomeSchema,
    reason: z.string().optional(),
    decidedBy: z.string(),
    decidedAt: z.string(),
});
export const permissionReceiptSchema = z.object({
    id: z.string(),
    receiptId: z.object({
        sessionId: z.string(),
        turnId: z.string(),
        entityId: z.string(),
    }),
    toolId: z.string(),
    actionSummary: z.string(),
    outcome: permissionOutcomeSchema,
    reason: z.string().optional(),
    decidedBy: z.string(),
    loggedAt: z.string(),
    version: z.number(),
});
export function buildPermissionReceipt(sessionId, turnId, toolId, actionSummary, outcome, reason, decidedBy, version) {
    const receiptId = {
        sessionId,
        turnId,
        entityId: toolId,
    };
    return {
        id: createReceiptId(sessionId, turnId, toolId),
        receiptId,
        toolId,
        actionSummary,
        outcome,
        reason,
        decidedBy,
        loggedAt: new Date().toISOString(),
        version,
    };
}
//# sourceMappingURL=permission.js.map