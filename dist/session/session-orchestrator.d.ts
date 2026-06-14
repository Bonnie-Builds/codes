import type { BonnieHarnessManifest, HarnessSession, HarnessRuntimeConfig, AcpSessionRequest, AcpPromptRequest, AcpSessionUpdate } from "../dto/index.js";
import type { LogSink } from "../observability/log-sink.js";
import type { HarnessInternalContext } from "./context-assembly.js";
import type { TurnController } from "./turn-controller.js";
import type { ToolRouter } from "./tool-router-stub.js";
import type { ModelRouter } from "./model-router-stub.js";
import type { PermissionGate } from "./permission-gate-stub.js";
export interface SessionMetadata {
    sessionId: string;
    worktreeRoot: string;
    manifestChecksum: string;
    createdAt: string;
    clientCapabilities: Record<string, string>;
    agentCount: number;
    skillCount: number;
    commandCount: number;
    activeTurnId: string | null;
    defaultAgentId: string;
    defaultModelId: string;
}
export interface SessionOrchestrator {
    readonly session: HarnessSession;
    readonly manifest: BonnieHarnessManifest;
    readonly logSink: LogSink;
    readonly turnController: TurnController;
    getSessionMetadata(): SessionMetadata;
    assembleTurnContext(agentId?: string, modelId?: string): HarnessInternalContext;
    startTurn(request: AcpPromptRequest): ReturnType<TurnController["startTurn"]>;
    cancelTurn(reason?: string): void;
    completeTurn(stopReason: string): void;
    errorTurn(error: unknown): void;
    buildAcpUpdate(kind: AcpSessionUpdate["kind"], summary: string, data?: Record<string, string>): AcpSessionUpdate;
    destroy(): void;
}
export interface SessionOrchestratorOptions {
    logSink?: LogSink;
    toolRouter?: ToolRouter;
    modelRouter?: ModelRouter;
    permissionGate?: PermissionGate;
    sessionId?: string;
}
export declare function createSessionOrchestrator(request: AcpSessionRequest, config: HarnessRuntimeConfig, options?: SessionOrchestratorOptions): Promise<SessionOrchestrator>;
//# sourceMappingURL=session-orchestrator.d.ts.map