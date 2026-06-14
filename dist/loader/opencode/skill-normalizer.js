import { basename, dirname } from "node:path";
import { parseFrontmatter } from "./frontmatter-parser.js";
import { buildProvenance } from "./provenance.js";
export function normalizeSkillFile(params) {
    const { filePath, content, adapterVersion } = params;
    const parsed = parseFrontmatter(content);
    if (parsed === null) {
        return null;
    }
    const fileName = basename(filePath, ".md");
    const name = parsed.frontmatter["name"] ?? fileName;
    const fmDescription = parsed.frontmatter["description"] ?? "";
    const body = parsed.body.trim();
    const skillContent = [fmDescription, body].filter(Boolean).join("\n\n");
    const normalizedPath = filePath.replace(/\\/g, "/");
    const parentMatch = normalizedPath.match(/\/agent\/([^/]+)\/skills\//);
    const agentIds = parentMatch ? [parentMatch[1]] : [];
    const spec = {
        id: fileName,
        name,
        content: skillContent,
        agentIds,
        provenance: buildProvenance({
            sourcePath: filePath,
            normalizedId: fileName,
            adapterVersion,
        }),
    };
    return spec;
}
//# sourceMappingURL=skill-normalizer.js.map