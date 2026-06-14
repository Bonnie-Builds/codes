import { z } from "zod";
export interface HarnessRuntimeConfig {
    worktreeRoot: string;
    clientCapabilities: Record<string, string>;
    providerEnvAvailable: boolean;
    protocolVersion: string;
    createdAt: string;
}
export declare const harnessRuntimeConfigSchema: z.ZodObject<{
    worktreeRoot: z.ZodString;
    clientCapabilities: z.ZodRecord<z.ZodString, z.ZodString>;
    providerEnvAvailable: z.ZodBoolean;
    protocolVersion: z.ZodString;
    createdAt: z.ZodString;
}, z.core.$strip>;
export interface HarnessSession {
    sessionId: string;
    worktreeRoot: string;
    agentId: string;
    manifestChecksum: string;
    clientCapabilities: Record<string, string>;
    activeTurnId: string | null;
    createdAt: string;
    version: number;
}
export declare const harnessSessionSchema: z.ZodObject<{
    sessionId: z.ZodString;
    worktreeRoot: z.ZodString;
    agentId: z.ZodString;
    manifestChecksum: z.ZodString;
    clientCapabilities: z.ZodRecord<z.ZodString, z.ZodString>;
    activeTurnId: z.ZodNullable<z.ZodString>;
    createdAt: z.ZodString;
    version: z.ZodNumber;
}, z.core.$strip>;
export type HarnessTurnStatus = "active" | "completed" | "cancelled" | "error";
export declare const harnessTurnStatusSchema: z.ZodEnum<{
    error: "error";
    cancelled: "cancelled";
    active: "active";
    completed: "completed";
}>;
export interface HarnessTurn {
    turnId: string;
    sessionId: string;
    status: HarnessTurnStatus;
    agentId: string;
    modelId: string;
    startedAt: string;
    endedAt: string | null;
    stopReason: string | null;
    cancellationRequested: boolean;
    version: number;
}
export declare const harnessTurnSchema: z.ZodObject<{
    turnId: z.ZodString;
    sessionId: z.ZodString;
    status: z.ZodEnum<{
        error: "error";
        cancelled: "cancelled";
        active: "active";
        completed: "completed";
    }>;
    agentId: z.ZodString;
    modelId: z.ZodString;
    startedAt: z.ZodString;
    endedAt: z.ZodNullable<z.ZodString>;
    stopReason: z.ZodNullable<z.ZodString>;
    cancellationRequested: z.ZodBoolean;
    version: z.ZodNumber;
}, z.core.$strip>;
//# sourceMappingURL=state.d.ts.map