import type { MemoryConfig } from "../dto/index.js";
export type ProjectMemoryMode = "cloud" | "local" | "self_hosted";
export interface ProjectMemoryModeResolutionOptions {
    persistedMemory?: MemoryConfig;
    readGlobalConfig?: boolean;
}
export declare function resolveProjectMemoryMode(worktreeRoot: string, options?: ProjectMemoryModeResolutionOptions): ProjectMemoryMode;
export declare function shouldExposeLocalMemoryTools(worktreeRoot: string, options?: ProjectMemoryModeResolutionOptions): boolean;
export declare function shouldExposeCloudMemoryTools(worktreeRoot: string, options?: ProjectMemoryModeResolutionOptions): boolean;
export declare function readProjectId(worktreeRoot: string): string | null;
//# sourceMappingURL=project-memory-mode.d.ts.map