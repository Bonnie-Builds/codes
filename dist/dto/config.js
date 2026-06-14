import { z } from "zod";
export const inferenceConfigSchema = z.object({
    baseUrl: z.string(),
    modelName: z.string(),
    apiKey: z.string().optional(),
});
export const providerEndpointConfigSchema = z.object({
    baseUrl: z.string(),
    apiKey: z.string().optional(),
    streaming: z.boolean().optional(),
});
export const memoryAuthConfigSchema = z.object({
    token: z.string().optional(),
    apiKey: z.string().optional(),
});
export const memoryConfigSchema = z.object({
    mode: z.enum(["cloud", "self_hosted", "local"]).optional(),
    endpointUrl: z.string().url().optional(),
    auth: memoryAuthConfigSchema.optional(),
});
export const bonnieConfigSchema = z.object({
    version: z.literal(1),
    token: z.string().optional(),
    trustedRepos: z.array(z.string()),
    memory: memoryConfigSchema.optional(),
    defaultMemoryEndpoint: z.string().url().optional(),
    inference: inferenceConfigSchema.optional(),
    providers: z.record(z.string(), providerEndpointConfigSchema).optional(),
});
export const authTokenSchema = z.object({
    token: z.string().min(1),
});
export const trustedRepoEntrySchema = z.object({
    path: z.string().startsWith("/"),
    approvedAt: z.string(),
});
export const loginCallbackSchema = z.object({
    token: z.string().min(1),
});
export const bootstrapReceiptSchema = z.object({
    timestamp: z.string(),
    worktreeRoot: z.string(),
    graphifyStatus: z.enum(["initialized", "unavailable", "skipped"]),
    mempalaceStatus: z.enum(["initialized", "unavailable", "skipped"]),
    manifestChecksum: z.string(),
    agentCount: z.number().int().nonnegative(),
    warnings: z.array(z.string()),
});
//# sourceMappingURL=config.js.map