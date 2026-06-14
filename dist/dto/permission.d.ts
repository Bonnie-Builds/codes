import { z } from "zod";
import type { ReceiptId } from "./ids.js";
export interface PermissionRequest {
    sessionId: string;
    turnId: string;
    toolId: string;
    toolName: string;
    actionSummary: string;
    permissionClass: string;
    requestedAt: string;
}
export declare const permissionRequestSchema: z.ZodObject<{
    sessionId: z.ZodString;
    turnId: z.ZodString;
    toolId: z.ZodString;
    toolName: z.ZodString;
    actionSummary: z.ZodString;
    permissionClass: z.ZodString;
    requestedAt: z.ZodString;
}, z.core.$strip>;
export type PermissionOutcome = "allowed" | "denied" | "error";
export declare const permissionOutcomeSchema: z.ZodEnum<{
    error: "error";
    denied: "denied";
    allowed: "allowed";
}>;
export interface PermissionDecision {
    sessionId: string;
    turnId: string;
    requestId: string;
    outcome: PermissionOutcome;
    reason?: string;
    decidedBy: string;
    decidedAt: string;
}
export declare const permissionDecisionSchema: z.ZodObject<{
    sessionId: z.ZodString;
    turnId: z.ZodString;
    requestId: z.ZodString;
    outcome: z.ZodEnum<{
        error: "error";
        denied: "denied";
        allowed: "allowed";
    }>;
    reason: z.ZodOptional<z.ZodString>;
    decidedBy: z.ZodString;
    decidedAt: z.ZodString;
}, z.core.$strip>;
export interface PermissionReceipt {
    id: string;
    receiptId: ReceiptId;
    toolId: string;
    actionSummary: string;
    outcome: PermissionOutcome;
    reason?: string;
    decidedBy: string;
    loggedAt: string;
    version: number;
}
export declare const permissionReceiptSchema: z.ZodObject<{
    id: z.ZodString;
    receiptId: z.ZodObject<{
        sessionId: z.ZodString;
        turnId: z.ZodString;
        entityId: z.ZodString;
    }, z.core.$strip>;
    toolId: z.ZodString;
    actionSummary: z.ZodString;
    outcome: z.ZodEnum<{
        error: "error";
        denied: "denied";
        allowed: "allowed";
    }>;
    reason: z.ZodOptional<z.ZodString>;
    decidedBy: z.ZodString;
    loggedAt: z.ZodString;
    version: z.ZodNumber;
}, z.core.$strip>;
export declare function buildPermissionReceipt(sessionId: string, turnId: string, toolId: string, actionSummary: string, outcome: PermissionOutcome, reason: string | undefined, decidedBy: string, version: number): PermissionReceipt;
//# sourceMappingURL=permission.d.ts.map