import { existsSync } from "node:fs";
import { join } from "node:path";
export function detectGraphifyCapability(worktreeRoot) {
    const candidate = join(worktreeRoot, "scripts", "graphify-scope.mjs");
    if (existsSync(candidate)) {
        return "available";
    }
    return "unavailable";
}
export function detectMempalaceCapability(worktreeRoot) {
    const candidate = join(worktreeRoot, "mempalace");
    if (existsSync(candidate)) {
        return "available";
    }
    return "unavailable";
}
//# sourceMappingURL=capability-detector.js.map