import type { AgentProfile, BonnieHarnessManifest, SubagentStructuredResult, SubagentTaskPayload } from "../dto/index.js";
import type { ChildRunRegistry } from "./child-run-registry.js";
import type { HookRegistry } from "./hook-registry.js";
export interface SubagentExecutionInput {
    childRunId: string;
    payload: SubagentTaskPayload;
    targetAgent: AgentProfile;
}
export interface SubagentExecutionOutput {
    summary: string;
    artifacts?: Record<string, string>;
    diagnostics?: Record<string, string>;
}
export type SubagentExecutor = (input: SubagentExecutionInput, signal: AbortSignal) => Promise<SubagentExecutionOutput>;
export interface SubagentAuthorizationResult {
    allowed: boolean;
    errorCode?: string;
    message?: string;
}
export interface SubagentLaunchRequest {
    sessionId: string;
    parentTurnId: string;
    parentAgentId: string;
    targetAgentId: string;
    task: string;
    scopedContext: Record<string, string>;
    worktreeRoot: string;
    requestedAt: string;
    depth: number;
}
export interface SubagentRuntime {
    authorizeLaunch(request: SubagentLaunchRequest): SubagentAuthorizationResult;
    launch(request: SubagentLaunchRequest, parentSignal: AbortSignal): Promise<SubagentStructuredResult>;
    getActiveChildRunCount(parentTurnId?: string): number;
}
export interface SubagentRuntimeOptions {
    manifest: BonnieHarnessManifest;
    executor: SubagentExecutor;
    hookRegistry?: HookRegistry;
    childRunRegistry?: ChildRunRegistry;
    maxResultChars?: number;
}
export declare function createSubagentRuntime(options: SubagentRuntimeOptions): SubagentRuntime;
//# sourceMappingURL=subagent-runtime.d.ts.map