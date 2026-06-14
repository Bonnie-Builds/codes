import type { ToolCallReceipt, ToolCallResult } from "../dto/tool.js";
import type { PermissionReceipt, PermissionOutcome } from "../dto/permission.js";
import type { ModelCallReceipt } from "../dto/model.js";
import type { SafeHarnessError } from "../dto/safe-error.js";
export type LogLevel = "info" | "warn" | "error" | "debug";
export type LifecycleEventKind = "session_created" | "session_destroyed" | "turn_started" | "turn_completed" | "turn_cancelled" | "turn_error";
export interface LifecycleEvent {
    event: LifecycleEventKind;
    sessionId: string;
    turnId?: string;
    timestamp: string;
    details?: Record<string, string>;
}
export interface LogSinkConfig {
    destination: "stdout" | "file";
    filePath?: string;
    level: LogLevel;
    format: "json";
}
export interface LogSink {
    logToolCall(receipt: ToolCallReceipt): void;
    logPermission(receipt: PermissionReceipt): void;
    logModelCall(receipt: ModelCallReceipt): void;
    logLifecycle(event: LifecycleEvent): void;
    logError(error: SafeHarnessError): void;
    logDebug(message: string, data?: Record<string, unknown>): void;
}
export declare function createLogSink(config?: Partial<LogSinkConfig>): LogSink;
export declare function createToolCallReceipt(sessionId: string, turnId: string, toolId: string, inputSummary: string, result: ToolCallResult, version: number): ToolCallReceipt;
export declare function createPermissionReceipt(sessionId: string, turnId: string, toolId: string, actionSummary: string, outcome: PermissionOutcome, reason: string | undefined, decidedBy: string, version: number): PermissionReceipt;
export declare function createModelCallReceipt(sessionId: string, turnId: string, providerId: string, modelId: string, reasoningClass: "standard" | "complex" | "specialized", routingReason: string, success: boolean, resultSummary: string, version: number, overrideSource?: string, errorCode?: string): ModelCallReceipt;
export declare function assertSafeForAcpOutput(obj: Record<string, unknown>): void;
//# sourceMappingURL=log-sink.d.ts.map