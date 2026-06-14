import { z } from "zod";
export const harnessRuntimeConfigSchema = z.object({
    worktreeRoot: z.string(),
    clientCapabilities: z.record(z.string(), z.string()),
    providerEnvAvailable: z.boolean(),
    protocolVersion: z.string(),
    createdAt: z.string(),
});
export const harnessSessionSchema = z.object({
    sessionId: z.string(),
    worktreeRoot: z.string(),
    agentId: z.string(),
    manifestChecksum: z.string(),
    clientCapabilities: z.record(z.string(), z.string()),
    activeTurnId: z.string().nullable(),
    createdAt: z.string(),
    version: z.number(),
});
export const harnessTurnStatusSchema = z.enum([
    "active",
    "completed",
    "cancelled",
    "error",
]);
export const harnessTurnSchema = z.object({
    turnId: z.string(),
    sessionId: z.string(),
    status: harnessTurnStatusSchema,
    agentId: z.string(),
    modelId: z.string(),
    startedAt: z.string(),
    endedAt: z.string().nullable(),
    stopReason: z.string().nullable(),
    cancellationRequested: z.boolean(),
    version: z.number(),
});
//# sourceMappingURL=state.js.map