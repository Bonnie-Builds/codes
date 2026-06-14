export function parseFrontmatter(content) {
    const normalized = content.replace(/\r\n/g, "\n");
    if (!normalized.startsWith("---\n")) {
        return null;
    }
    const afterOpening = normalized.slice(4);
    const closingIndex = afterOpening.indexOf("\n---\n");
    let frontmatterRaw;
    let body;
    if (closingIndex === -1) {
        if (afterOpening.endsWith("\n---")) {
            frontmatterRaw = afterOpening.slice(0, afterOpening.length - 4);
            body = "";
        }
        else {
            return null;
        }
    }
    else {
        frontmatterRaw = afterOpening.slice(0, closingIndex);
        body = afterOpening.slice(closingIndex + 5);
    }
    const frontmatter = parseKeyValueLines(frontmatterRaw);
    if (frontmatter === null) {
        return null;
    }
    return { frontmatter, body };
}
function parseKeyValueLines(raw) {
    const result = {};
    const lines = raw.split("\n");
    let i = 0;
    while (i < lines.length) {
        const line = lines[i];
        if (line === undefined || line.trim() === "") {
            i++;
            continue;
        }
        const colonIndex = line.indexOf(":");
        if (colonIndex === -1) {
            i++;
            continue;
        }
        const key = line.slice(0, colonIndex).trim();
        const remainder = line.slice(colonIndex + 1);
        if (remainder === " >-" || remainder === " >" || remainder === " |" || remainder === " |-") {
            const continuationLines = [];
            i++;
            while (i < lines.length) {
                const contLine = lines[i];
                if (contLine === undefined || contLine.trim() === "") {
                    i++;
                    continue;
                }
                if (contLine.startsWith("  ") || contLine.startsWith("\t")) {
                    continuationLines.push(contLine.trimStart());
                    i++;
                }
                else {
                    break;
                }
            }
            result[key] = continuationLines.join(" ");
            continue;
        }
        const value = remainder.trim() === "" ? "" : remainder.trim();
        result[key] = stripYamlQuotes(value);
        i++;
    }
    return result;
}
function stripYamlQuotes(value) {
    if (value.length >= 2) {
        if ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))) {
            return value.slice(1, -1);
        }
    }
    return value;
}
//# sourceMappingURL=frontmatter-parser.js.map