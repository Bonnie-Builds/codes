export type HookEventName = "pre-turn" | "post-turn" | "pre-tool" | "post-tool" | "subagent-start" | "subagent-complete" | "subagent-error";
export interface HookEventPayload {
    event: HookEventName;
    sessionId: string;
    turnId?: string;
    agentId?: string;
    targetAgentId?: string;
    toolId?: string;
    status?: string;
    summary?: string;
    details: Record<string, string>;
    emittedAt: string;
}
export interface HookExecutionResult {
    blocked: boolean;
    diagnostics: Record<string, string>;
}
export type HookHandler = (payload: HookEventPayload, signal: AbortSignal) => void | Promise<void>;
export interface HookRegistry {
    register(event: HookEventName, handler: HookHandler): void;
    run(event: HookEventPayload, signal: AbortSignal): Promise<HookExecutionResult>;
    getRegisteredEventCount(event: HookEventName): number;
}
export declare function createHookRegistry(): HookRegistry;
export declare function buildHookPayload(input: {
    event: HookEventName;
    sessionId: string;
    turnId?: string;
    agentId?: string;
    targetAgentId?: string;
    toolId?: string;
    status?: string;
    summary?: string;
    details?: Record<string, string>;
}): HookEventPayload;
export declare function redactHookPayload(payload: HookEventPayload): HookEventPayload;
//# sourceMappingURL=hook-registry.d.ts.map