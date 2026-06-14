import type { SessionOrchestrator } from "./session-orchestrator.js";
export declare function registerSession(worktreeRoot: string, session: SessionOrchestrator): void;
export declare function deregisterSession(worktreeRoot: string): void;
export declare function getSessionByRoot(worktreeRoot: string): SessionOrchestrator | undefined;
export declare function hasSessionForRoot(worktreeRoot: string): boolean;
export declare function getActiveSessionCount(): number;
export declare function clearRegistry(): void;
//# sourceMappingURL=session-registry.d.ts.map