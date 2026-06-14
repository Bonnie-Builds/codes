import { basename } from "node:path";
import { parseFrontmatter } from "./frontmatter-parser.js";
import { buildProvenance } from "./provenance.js";
export function normalizeAgentFile(params) {
    const { filePath, content, adapterVersion } = params;
    const parsed = parseFrontmatter(content);
    if (parsed === null) {
        return null;
    }
    const fileName = basename(filePath, ".md");
    const fmDescription = parsed.frontmatter["description"] ?? "";
    const body = parsed.body.trim();
    const description = [fmDescription, body].filter(Boolean).join("\n\n");
    const name = parsed.frontmatter["name"] ?? fileName;
    const modelOverride = parsed.frontmatter["model"] ?? undefined;
    const role = detectAgentRole(filePath);
    const profile = {
        id: fileName,
        name,
        description,
        role,
        skillIds: [],
        subagentIds: [],
        modelOverride,
        provenance: buildProvenance({
            sourcePath: filePath,
            normalizedId: fileName,
            adapterVersion,
        }),
    };
    return profile;
}
function detectAgentRole(filePath) {
    const normalized = filePath.replace(/\\/g, "/");
    if (normalized.includes("/subagents/")) {
        return "subagent";
    }
    if (normalized.includes("/skills/")) {
        return "specialist";
    }
    const primaryFlat = normalized.match(/\/(?:agent|agents)\/([^/]+)\.md$/);
    if (primaryFlat) {
        return "primary";
    }
    const primaryNested = normalized.match(/\/agent\/([^/]+)\/\1\.md$/);
    if (primaryNested) {
        return "primary";
    }
    return "specialist";
}
//# sourceMappingURL=agent-normalizer.js.map