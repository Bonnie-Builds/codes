import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
export function readRepoRules(worktreeRoot) {
    const results = [];
    collectIfExists(worktreeRoot, "AGENTS.md", results);
    const packagesDir = join(worktreeRoot, "packages");
    if (existsSync(packagesDir)) {
        try {
            const entries = readdirSync(packagesDir, { withFileTypes: true });
            for (const entry of entries) {
                if (entry.isDirectory()) {
                    collectIfExists(join(packagesDir, entry.name), "AGENTS.md", results);
                }
            }
        }
        catch {
        }
    }
    return results;
}
function collectIfExists(dir, fileName, results) {
    const fullPath = join(dir, fileName);
    if (!existsSync(fullPath)) {
        return;
    }
    try {
        const content = readFileSync(fullPath, "utf-8");
        results.push({ path: fullPath, content });
    }
    catch {
    }
}
//# sourceMappingURL=repo-rules-reader.js.map