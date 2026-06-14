export interface MemoryIndexCommandOptions {
    repoId?: string;
    branch?: string;
    ref?: string;
    scopes: string[];
    force: boolean;
    worktreeRoot: string;
}
export declare function runMemoryIndexCommand(options: MemoryIndexCommandOptions): Promise<void>;
//# sourceMappingURL=index.d.ts.map