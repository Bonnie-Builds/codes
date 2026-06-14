import { z } from "zod";
import { createReceiptId } from "./ids.js";
export const toolPermissionClassSchema = z.enum([
    "read-only",
    "workspace-write",
    "command-exec",
    "network",
    "credentialed-provider",
    "mcp",
    "browser-devtools",
    "future-service-bridge",
    "subagent-delegation",
]);
export const toolDescriptorSchema = z.object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
    permissionClass: toolPermissionClassSchema,
    requiresPermission: z.boolean(),
    inputSchema: z.record(z.string(), z.string()),
    optionalInputSchema: z.record(z.string(), z.string()).optional(),
});
export const toolCallRequestSchema = z.object({
    sessionId: z.string(),
    turnId: z.string(),
    toolId: z.string(),
    agentId: z.string().optional(),
    input: z.record(z.string(), z.string()),
    requestedAt: z.string(),
});
export const subagentResultStatusSchema = z.enum([
    "completed",
    "cancelled",
    "error",
    "denied",
]);
export const subagentTaskPayloadSchema = z.object({
    parentSessionId: z.string(),
    parentTurnId: z.string(),
    parentAgentId: z.string(),
    targetAgentId: z.string(),
    task: z.string(),
    scopedContext: z.record(z.string(), z.string()),
    worktreeRoot: z.string(),
    requestedAt: z.string(),
});
export const subagentStructuredResultSchema = z.object({
    targetAgentId: z.string(),
    status: subagentResultStatusSchema,
    summary: z.string(),
    artifacts: z.record(z.string(), z.string()),
    diagnostics: z.record(z.string(), z.string()),
    truncated: z.boolean(),
    completedAt: z.string(),
});
export const toolCallResultSchema = z.object({
    success: z.boolean(),
    output: z.string(),
    errorCode: z.string().optional(),
    completedAt: z.string(),
});
export const toolCallReceiptSchema = z.object({
    id: z.string(),
    receiptId: z.object({
        sessionId: z.string(),
        turnId: z.string(),
        entityId: z.string(),
    }),
    toolId: z.string(),
    inputSummary: z.string(),
    success: z.boolean(),
    errorCode: z.string().optional(),
    loggedAt: z.string(),
    version: z.number(),
});
export function buildToolCallReceipt(sessionId, turnId, toolId, inputSummary, result, version) {
    const receiptId = {
        sessionId,
        turnId,
        entityId: toolId,
    };
    return {
        id: createReceiptId(sessionId, turnId, toolId),
        receiptId,
        toolId,
        inputSummary,
        success: result.success,
        errorCode: result.errorCode,
        loggedAt: new Date().toISOString(),
        version,
    };
}
//# sourceMappingURL=tool.js.map