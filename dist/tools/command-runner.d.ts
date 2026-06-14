import type { CommandToolRequest, CommandToolResult } from "../dto/index.js";
export interface CommandRunnerOptions {
    sessionRoot: string;
    budgetMs?: number;
    outputCap?: number;
    enforceWorktreeScope?: boolean;
}
export declare function isPathWithinRoot(candidate: string, sessionRoot: string): boolean;
export interface CommandRunner {
    execute(request: CommandToolRequest, signal: AbortSignal): Promise<CommandToolResult>;
}
export declare function createCommandRunner(options: CommandRunnerOptions): CommandRunner;
//# sourceMappingURL=command-runner.d.ts.map