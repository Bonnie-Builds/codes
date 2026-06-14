import { z } from "zod";
export type CommandCapabilityStatus = "available" | "unavailable" | "error" | "unknown";
export declare const commandCapabilityStatusSchema: z.ZodEnum<{
    unknown: "unknown";
    error: "error";
    unavailable: "unavailable";
    available: "available";
}>;
export interface CommandCapabilityResult {
    commandName: string;
    status: CommandCapabilityStatus;
    reason?: string;
    checkedAt: string;
}
export declare const commandCapabilityResultSchema: z.ZodObject<{
    commandName: z.ZodString;
    status: z.ZodEnum<{
        unknown: "unknown";
        error: "error";
        unavailable: "unavailable";
        available: "available";
    }>;
    reason: z.ZodOptional<z.ZodString>;
    checkedAt: z.ZodString;
}, z.core.$strip>;
export interface CommandToolRequest {
    sessionId: string;
    turnId: string;
    commandName: string;
    args: string[];
    requestedAt: string;
}
export declare const commandToolRequestSchema: z.ZodObject<{
    sessionId: z.ZodString;
    turnId: z.ZodString;
    commandName: z.ZodString;
    args: z.ZodArray<z.ZodString>;
    requestedAt: z.ZodString;
}, z.core.$strip>;
export interface CommandToolResult {
    success: boolean;
    output: string;
    stderr?: string;
    exitCode: number | null;
    errorCode?: string;
    completedAt: string;
}
export declare const commandToolResultSchema: z.ZodObject<{
    success: z.ZodBoolean;
    output: z.ZodString;
    stderr: z.ZodOptional<z.ZodString>;
    exitCode: z.ZodNullable<z.ZodNumber>;
    errorCode: z.ZodOptional<z.ZodString>;
    completedAt: z.ZodString;
}, z.core.$strip>;
//# sourceMappingURL=command.d.ts.map