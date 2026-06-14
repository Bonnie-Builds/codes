import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
export function bundleDocs(params) {
    const { docsRoot, knownAgentIds, knownSkillIds } = params;
    const agentDocs = new Map();
    const skillDocs = new Map();
    const orphanDocs = [];
    if (!existsSync(docsRoot)) {
        return { agentDocs, skillDocs, orphanDocs };
    }
    const allFiles = walkDir(docsRoot);
    for (const absPath of allFiles) {
        if (!absPath.endsWith(".md")) {
            continue;
        }
        let content;
        try {
            content = readFileSync(absPath, "utf-8");
        }
        catch {
            continue;
        }
        const relPath = relative(docsRoot, absPath);
        const doc = { relativePath: relPath, content };
        const matched = matchDocToEntity(relPath, knownAgentIds, knownSkillIds);
        if (matched === null) {
            orphanDocs.push(doc);
        }
        else if (matched.entityType === "agent") {
            const existing = agentDocs.get(matched.entityId);
            if (existing) {
                existing.push(doc);
            }
            else {
                agentDocs.set(matched.entityId, [doc]);
            }
        }
        else {
            const existing = skillDocs.get(matched.entityId);
            if (existing) {
                existing.push(doc);
            }
            else {
                skillDocs.set(matched.entityId, [doc]);
            }
        }
    }
    return { agentDocs, skillDocs, orphanDocs };
}
function matchDocToEntity(relPath, agentIds, skillIds) {
    const segments = relPath.replace(/\\/g, "/").split("/");
    const fileName = segments[segments.length - 1] ?? "";
    const fileNameWithoutExt = fileName.replace(/\.md$/, "");
    const candidateSegments = [...segments, fileNameWithoutExt];
    for (const segment of candidateSegments) {
        if (agentIds.has(segment)) {
            return { entityType: "agent", entityId: segment };
        }
        if (skillIds.has(segment)) {
            return { entityType: "skill", entityId: segment };
        }
    }
    return null;
}
function walkDir(root) {
    const results = [];
    try {
        const entries = readdirSync(root, { withFileTypes: true });
        for (const entry of entries) {
            const fullPath = join(root, entry.name);
            if (entry.isDirectory()) {
                results.push(...walkDir(fullPath));
            }
            else if (entry.isFile()) {
                results.push(fullPath);
            }
        }
    }
    catch {
    }
    return results;
}
//# sourceMappingURL=docs-bundler.js.map