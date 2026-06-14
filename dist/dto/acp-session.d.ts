import { z } from "zod";
export interface AcpSessionRequest {
    worktreeRoot: string;
    clientCapabilities?: Record<string, string>;
    clientSessionId?: string;
}
export declare const acpSessionRequestSchema: z.ZodObject<{
    worktreeRoot: z.ZodString;
    clientCapabilities: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
    clientSessionId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type AcpPromptRole = "user" | "agent";
export declare const acpPromptRoleSchema: z.ZodEnum<{
    user: "user";
    agent: "agent";
}>;
export interface AcpPromptMessagePart {
    type: "text" | "tool_use" | "tool_result";
    text?: string;
    toolUseId?: string;
    toolName?: string;
    toolInput?: Record<string, string>;
    toolResultContent?: string;
    toolResultIsError?: boolean;
}
export declare const acpPromptMessagePartSchema: z.ZodObject<{
    type: z.ZodEnum<{
        text: "text";
        tool_use: "tool_use";
        tool_result: "tool_result";
    }>;
    text: z.ZodOptional<z.ZodString>;
    toolUseId: z.ZodOptional<z.ZodString>;
    toolName: z.ZodOptional<z.ZodString>;
    toolInput: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
    toolResultContent: z.ZodOptional<z.ZodString>;
    toolResultIsError: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>;
export interface AcpPromptMessage {
    role: AcpPromptRole;
    parts: AcpPromptMessagePart[];
}
export declare const acpPromptMessageSchema: z.ZodObject<{
    role: z.ZodEnum<{
        user: "user";
        agent: "agent";
    }>;
    parts: z.ZodArray<z.ZodObject<{
        type: z.ZodEnum<{
            text: "text";
            tool_use: "tool_use";
            tool_result: "tool_result";
        }>;
        text: z.ZodOptional<z.ZodString>;
        toolUseId: z.ZodOptional<z.ZodString>;
        toolName: z.ZodOptional<z.ZodString>;
        toolInput: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
        toolResultContent: z.ZodOptional<z.ZodString>;
        toolResultIsError: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export interface AcpPromptRequest {
    sessionId: string;
    messages: AcpPromptMessage[];
    agentId?: string;
    modelId?: string;
}
export declare const acpPromptRequestSchema: z.ZodObject<{
    sessionId: z.ZodString;
    messages: z.ZodArray<z.ZodObject<{
        role: z.ZodEnum<{
            user: "user";
            agent: "agent";
        }>;
        parts: z.ZodArray<z.ZodObject<{
            type: z.ZodEnum<{
                text: "text";
                tool_use: "tool_use";
                tool_result: "tool_result";
            }>;
            text: z.ZodOptional<z.ZodString>;
            toolUseId: z.ZodOptional<z.ZodString>;
            toolName: z.ZodOptional<z.ZodString>;
            toolInput: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
            toolResultContent: z.ZodOptional<z.ZodString>;
            toolResultIsError: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
    agentId: z.ZodOptional<z.ZodString>;
    modelId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export interface AcpCancelNotice {
    sessionId: string;
    reason?: string;
}
export declare const acpCancelNoticeSchema: z.ZodObject<{
    sessionId: z.ZodString;
    reason: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type AcpSessionUpdateKind = "progress" | "tool_call" | "tool_result" | "permission_request" | "error" | "complete";
export declare const acpSessionUpdateKindSchema: z.ZodEnum<{
    error: "error";
    tool_result: "tool_result";
    progress: "progress";
    tool_call: "tool_call";
    permission_request: "permission_request";
    complete: "complete";
}>;
export interface AcpSessionUpdate {
    sessionId: string;
    kind: AcpSessionUpdateKind;
    summary: string;
    data?: Record<string, string>;
    timestamp: string;
}
export declare const acpSessionUpdateSchema: z.ZodObject<{
    sessionId: z.ZodString;
    kind: z.ZodEnum<{
        error: "error";
        tool_result: "tool_result";
        progress: "progress";
        tool_call: "tool_call";
        permission_request: "permission_request";
        complete: "complete";
    }>;
    summary: z.ZodString;
    data: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
    timestamp: z.ZodString;
}, z.core.$strip>;
//# sourceMappingURL=acp-session.d.ts.map