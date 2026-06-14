import { basename } from "node:path";
import { parseFrontmatter } from "./frontmatter-parser.js";
import { buildProvenance } from "./provenance.js";
export function normalizeCommandFile(params) {
    const { filePath, content, adapterVersion } = params;
    const parsed = parseFrontmatter(content);
    if (parsed === null) {
        return null;
    }
    const fileName = basename(filePath, ".md");
    const name = parsed.frontmatter["name"] ?? fileName;
    const description = parsed.frontmatter["description"] ?? "";
    const body = parsed.body.trim();
    const spec = {
        id: fileName,
        name,
        description,
        content: body,
        agentIds: [],
        provenance: buildProvenance({
            sourcePath: filePath,
            normalizedId: fileName,
            adapterVersion,
        }),
    };
    return spec;
}
//# sourceMappingURL=command-normalizer.js.map