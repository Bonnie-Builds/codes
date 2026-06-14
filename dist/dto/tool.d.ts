import { z } from "zod";
import type { ReceiptId } from "./ids.js";
export type ToolPermissionClass = "read-only" | "workspace-write" | "command-exec" | "network" | "credentialed-provider" | "mcp" | "browser-devtools" | "future-service-bridge" | "subagent-delegation";
export declare const toolPermissionClassSchema: z.ZodEnum<{
    "read-only": "read-only";
    "workspace-write": "workspace-write";
    "command-exec": "command-exec";
    network: "network";
    "credentialed-provider": "credentialed-provider";
    mcp: "mcp";
    "browser-devtools": "browser-devtools";
    "future-service-bridge": "future-service-bridge";
    "subagent-delegation": "subagent-delegation";
}>;
export interface ToolDescriptor {
    id: string;
    name: string;
    description: string;
    permissionClass: ToolPermissionClass;
    requiresPermission: boolean;
    inputSchema: Record<string, string>;
    optionalInputSchema?: Record<string, string>;
}
export declare const toolDescriptorSchema: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    description: z.ZodString;
    permissionClass: z.ZodEnum<{
        "read-only": "read-only";
        "workspace-write": "workspace-write";
        "command-exec": "command-exec";
        network: "network";
        "credentialed-provider": "credentialed-provider";
        mcp: "mcp";
        "browser-devtools": "browser-devtools";
        "future-service-bridge": "future-service-bridge";
        "subagent-delegation": "subagent-delegation";
    }>;
    requiresPermission: z.ZodBoolean;
    inputSchema: z.ZodRecord<z.ZodString, z.ZodString>;
    optionalInputSchema: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
}, z.core.$strip>;
export interface ToolCallRequest {
    sessionId: string;
    turnId: string;
    toolId: string;
    agentId?: string;
    input: Record<string, string>;
    requestedAt: string;
}
export declare const toolCallRequestSchema: z.ZodObject<{
    sessionId: z.ZodString;
    turnId: z.ZodString;
    toolId: z.ZodString;
    agentId: z.ZodOptional<z.ZodString>;
    input: z.ZodRecord<z.ZodString, z.ZodString>;
    requestedAt: z.ZodString;
}, z.core.$strip>;
export type SubagentResultStatus = "completed" | "cancelled" | "error" | "denied";
export declare const subagentResultStatusSchema: z.ZodEnum<{
    error: "error";
    cancelled: "cancelled";
    completed: "completed";
    denied: "denied";
}>;
export interface SubagentTaskPayload {
    parentSessionId: string;
    parentTurnId: string;
    parentAgentId: string;
    targetAgentId: string;
    task: string;
    scopedContext: Record<string, string>;
    worktreeRoot: string;
    requestedAt: string;
}
export declare const subagentTaskPayloadSchema: z.ZodObject<{
    parentSessionId: z.ZodString;
    parentTurnId: z.ZodString;
    parentAgentId: z.ZodString;
    targetAgentId: z.ZodString;
    task: z.ZodString;
    scopedContext: z.ZodRecord<z.ZodString, z.ZodString>;
    worktreeRoot: z.ZodString;
    requestedAt: z.ZodString;
}, z.core.$strip>;
export interface SubagentStructuredResult {
    targetAgentId: string;
    status: SubagentResultStatus;
    summary: string;
    artifacts: Record<string, string>;
    diagnostics: Record<string, string>;
    truncated: boolean;
    completedAt: string;
}
export declare const subagentStructuredResultSchema: z.ZodObject<{
    targetAgentId: z.ZodString;
    status: z.ZodEnum<{
        error: "error";
        cancelled: "cancelled";
        completed: "completed";
        denied: "denied";
    }>;
    summary: z.ZodString;
    artifacts: z.ZodRecord<z.ZodString, z.ZodString>;
    diagnostics: z.ZodRecord<z.ZodString, z.ZodString>;
    truncated: z.ZodBoolean;
    completedAt: z.ZodString;
}, z.core.$strip>;
export interface ToolCallResult {
    success: boolean;
    output: string;
    errorCode?: string;
    completedAt: string;
}
export declare const toolCallResultSchema: z.ZodObject<{
    success: z.ZodBoolean;
    output: z.ZodString;
    errorCode: z.ZodOptional<z.ZodString>;
    completedAt: z.ZodString;
}, z.core.$strip>;
export interface ToolCallReceipt {
    id: string;
    receiptId: ReceiptId;
    toolId: string;
    inputSummary: string;
    success: boolean;
    errorCode?: string;
    loggedAt: string;
    version: number;
}
export declare const toolCallReceiptSchema: z.ZodObject<{
    id: z.ZodString;
    receiptId: z.ZodObject<{
        sessionId: z.ZodString;
        turnId: z.ZodString;
        entityId: z.ZodString;
    }, z.core.$strip>;
    toolId: z.ZodString;
    inputSummary: z.ZodString;
    success: z.ZodBoolean;
    errorCode: z.ZodOptional<z.ZodString>;
    loggedAt: z.ZodString;
    version: z.ZodNumber;
}, z.core.$strip>;
export declare function buildToolCallReceipt(sessionId: string, turnId: string, toolId: string, inputSummary: string, result: ToolCallResult, version: number): ToolCallReceipt;
//# sourceMappingURL=tool.d.ts.map