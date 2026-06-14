import type { HarnessTurn, AcpPromptRequest, ToolCallResult } from "../dto/index.js";
import type { LogSink } from "../observability/log-sink.js";
import type { HarnessInternalContext } from "./context-assembly.js";
import type { ToolRouter } from "./tool-router-stub.js";
import type { ModelRouter } from "./model-router-stub.js";
import type { PermissionGate } from "./permission-gate-stub.js";
import type { ProviderMessage } from "../model-router/provider-adapter.js";
import type { ProviderToolDefinition } from "../model-router/provider-adapter.js";
export interface TurnController {
    startTurn(request: AcpPromptRequest, internalContext: HarnessInternalContext): HarnessTurn;
    cancelTurn(reason?: string): void;
    completeTurn(stopReason: string): void;
    errorTurn(error: unknown): void;
    getActiveTurn(): HarnessTurn | null;
    getAbortSignal(): AbortSignal | undefined;
    executeToolCall(toolId: string, input: Record<string, string>): Promise<string>;
    executeToolCallResult(toolId: string, input: Record<string, string>): Promise<ToolCallResult>;
    executeModelCall(messages: ProviderMessage[], reasoningClass: "standard" | "complex" | "specialized", tools?: ProviderToolDefinition[]): Promise<string>;
    checkToolPermission(toolId: string, toolName: string, actionSummary: string, permissionClass: string): Promise<boolean>;
}
export declare function createTurnController(sessionId: string, agentId: string, modelId: string, logSink: LogSink, toolRouter: ToolRouter, modelRouter: ModelRouter, permissionGate: PermissionGate): TurnController;
//# sourceMappingURL=turn-controller.d.ts.map