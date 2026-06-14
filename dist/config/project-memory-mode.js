import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { bonnieConfigSchema, bonnieProjectConfigSchema } from "../dto/index.js";
const BONNIE_PROJECT_CONFIG = join(".bonnie", "project.json");
const BONNIE_GLOBAL_CONFIG = join(".bonnie", "config.json");
export function resolveProjectMemoryMode(worktreeRoot, options = {}) {
    const persistedMode = options.persistedMemory?.mode ?? (options.readGlobalConfig === false ? null : readGlobalMemoryMode());
    if (persistedMode === "self_hosted" || persistedMode === "local") {
        return persistedMode;
    }
    const config = readProjectMemoryConfig(worktreeRoot);
    return config?.memory.mode ?? "cloud";
}
export function shouldExposeLocalMemoryTools(worktreeRoot, options = {}) {
    return resolveProjectMemoryMode(worktreeRoot, options) === "local";
}
export function shouldExposeCloudMemoryTools(worktreeRoot, options = {}) {
    return resolveProjectMemoryMode(worktreeRoot, options) !== "local";
}
export function readProjectId(worktreeRoot) {
    const config = readProjectMemoryConfig(worktreeRoot);
    return config?.projectId ?? null;
}
function readProjectMemoryConfig(worktreeRoot) {
    const projectConfigPath = join(worktreeRoot, BONNIE_PROJECT_CONFIG);
    if (!existsSync(projectConfigPath)) {
        return null;
    }
    try {
        const parsed = bonnieProjectConfigSchema.safeParse(JSON.parse(readFileSync(projectConfigPath, "utf-8")));
        if (!parsed.success) {
            return null;
        }
        return {
            projectId: parsed.data.projectId,
            memory: { mode: parsed.data.memory.mode },
        };
    }
    catch {
        return null;
    }
}
function readGlobalMemoryMode() {
    const globalConfigPath = join(homedir(), BONNIE_GLOBAL_CONFIG);
    if (!existsSync(globalConfigPath)) {
        return null;
    }
    try {
        const parsed = bonnieConfigSchema.safeParse(JSON.parse(readFileSync(globalConfigPath, "utf-8")));
        if (!parsed.success) {
            return null;
        }
        return parsed.data.memory?.mode ?? null;
    }
    catch {
        return null;
    }
}
//# sourceMappingURL=project-memory-mode.js.map