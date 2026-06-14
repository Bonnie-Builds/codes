export interface ChildRunRecord {
    childRunId: string;
    parentTurnId: string;
    targetAgentId: string;
    abortController: AbortController;
    startedAt: string;
}
export interface RegisteredChildRun {
    record: ChildRunRecord;
    cleanup(): void;
}
export interface ChildRunRegistry {
    registerChildRun(input: {
        parentTurnId: string;
        targetAgentId: string;
        parentSignal: AbortSignal;
    }): RegisteredChildRun;
    abortChildrenForTurn(parentTurnId: string, reason: string): void;
    getActiveChildRunCount(parentTurnId?: string): number;
}
export declare function createChildRunRegistry(): ChildRunRegistry;
//# sourceMappingURL=child-run-registry.d.ts.map