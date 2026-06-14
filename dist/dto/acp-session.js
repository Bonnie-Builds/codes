import { z } from "zod";
export const acpSessionRequestSchema = z.object({
    worktreeRoot: z.string(),
    clientCapabilities: z.record(z.string(), z.string()).optional(),
    clientSessionId: z.string().optional(),
});
export const acpPromptRoleSchema = z.enum(["user", "agent"]);
export const acpPromptMessagePartSchema = z.object({
    type: z.enum(["text", "tool_use", "tool_result"]),
    text: z.string().optional(),
    toolUseId: z.string().optional(),
    toolName: z.string().optional(),
    toolInput: z.record(z.string(), z.string()).optional(),
    toolResultContent: z.string().optional(),
    toolResultIsError: z.boolean().optional(),
});
export const acpPromptMessageSchema = z.object({
    role: acpPromptRoleSchema,
    parts: z.array(acpPromptMessagePartSchema),
});
export const acpPromptRequestSchema = z.object({
    sessionId: z.string(),
    messages: z.array(acpPromptMessageSchema),
    agentId: z.string().optional(),
    modelId: z.string().optional(),
});
export const acpCancelNoticeSchema = z.object({
    sessionId: z.string(),
    reason: z.string().optional(),
});
export const acpSessionUpdateKindSchema = z.enum([
    "progress",
    "tool_call",
    "tool_result",
    "permission_request",
    "error",
    "complete",
]);
export const acpSessionUpdateSchema = z.object({
    sessionId: z.string(),
    kind: acpSessionUpdateKindSchema,
    summary: z.string(),
    data: z.record(z.string(), z.string()).optional(),
    timestamp: z.string(),
});
//# sourceMappingURL=acp-session.js.map