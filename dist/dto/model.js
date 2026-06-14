import { z } from "zod";
import { createReceiptId } from "./ids.js";
export const modelRouteRequestSchema = z.object({
    sessionId: z.string(),
    turnId: z.string(),
    agentId: z.string(),
    skillId: z.string().optional(),
    reasoningClass: z.enum(["standard", "complex", "specialized"]),
    purpose: z.string(),
    requestedAt: z.string(),
});
export const modelRouteDecisionSchema = z.object({
    sessionId: z.string(),
    turnId: z.string(),
    providerId: z.string(),
    modelId: z.string(),
    reasoningClass: z.enum(["standard", "complex", "specialized"]),
    routingReason: z.string(),
    overrideSource: z.string().optional(),
    decidedAt: z.string(),
});
export const modelCallReceiptSchema = z.object({
    id: z.string(),
    receiptId: z.object({
        sessionId: z.string(),
        turnId: z.string(),
        entityId: z.string(),
    }),
    providerId: z.string(),
    modelId: z.string(),
    reasoningClass: z.enum(["standard", "complex", "specialized"]),
    routingReason: z.string(),
    overrideSource: z.string().optional(),
    success: z.boolean(),
    errorCode: z.string().optional(),
    resultSummary: z.string(),
    loggedAt: z.string(),
    version: z.number(),
});
export function buildModelCallReceipt(sessionId, turnId, providerId, modelId, reasoningClass, routingReason, success, resultSummary, version, overrideSource, errorCode) {
    const entityId = `${providerId}/${modelId}`;
    const receiptId = {
        sessionId,
        turnId,
        entityId,
    };
    return {
        id: createReceiptId(sessionId, turnId, entityId),
        receiptId,
        providerId,
        modelId,
        reasoningClass,
        routingReason,
        overrideSource,
        success,
        errorCode,
        resultSummary,
        loggedAt: new Date().toISOString(),
        version,
    };
}
export const modelRouteRefSchema = z.object({
    providerId: z.string(),
    modelId: z.string(),
    reasoningClass: z.enum(["standard", "complex", "specialized"]),
});
export const modelRouteRuleSchema = z.object({
    id: z.string(),
    match: z.object({
        agentId: z.string().optional(),
        skillId: z.string().optional(),
        commandId: z.string().optional(),
        reasoningClass: z.enum(["standard", "complex", "specialized"]).optional(),
    }),
    route: modelRouteRefSchema,
});
export const providerCredentialRefSchema = z.object({
    providerId: z.string(),
    source: z.enum(["environment", "secret-manager"]),
    env: z.array(z.string()).optional(),
    secretRef: z.string().optional(),
});
export const harnessModelRoutingConfigSchema = z.object({
    version: z.number(),
    defaults: modelRouteRefSchema,
    routes: z.array(modelRouteRuleSchema),
    providerCredentials: z.array(providerCredentialRefSchema),
});
export const providerCredentialRequestSchema = z.object({
    providerId: z.string(),
    credentialName: z.string(),
    requiredEnv: z.array(z.string()),
    purpose: z.enum(["model-call", "mcp-server"]),
});
export const providerCredentialHandleSchema = z.object({
    providerId: z.string(),
    credentialName: z.string(),
    source: z.enum(["environment", "secret-manager"]),
    redactedSummary: z.string(),
});
//# sourceMappingURL=model.js.map