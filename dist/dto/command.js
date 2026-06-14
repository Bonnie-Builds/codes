import { z } from "zod";
export const commandCapabilityStatusSchema = z.enum([
    "available",
    "unavailable",
    "error",
    "unknown",
]);
export const commandCapabilityResultSchema = z.object({
    commandName: z.string(),
    status: commandCapabilityStatusSchema,
    reason: z.string().optional(),
    checkedAt: z.string(),
});
export const commandToolRequestSchema = z.object({
    sessionId: z.string(),
    turnId: z.string(),
    commandName: z.string(),
    args: z.array(z.string()),
    requestedAt: z.string(),
});
export const commandToolResultSchema = z.object({
    success: z.boolean(),
    output: z.string(),
    stderr: z.string().optional(),
    exitCode: z.number().nullable(),
    errorCode: z.string().optional(),
    completedAt: z.string(),
});
//# sourceMappingURL=command.js.map