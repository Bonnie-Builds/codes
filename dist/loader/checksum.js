import { createHash } from "node:crypto";
export function computeManifestChecksum(manifest) {
    const json = serializeDeterministic(manifest);
    return createHash("sha256").update(json, "utf8").digest("hex");
}
function serializeDeterministic(value) {
    return JSON.stringify(value, deterministicReplacer);
}
function deterministicReplacer(_key, value) {
    if (value === null) {
        return null;
    }
    if (Array.isArray(value)) {
        return value;
    }
    if (typeof value === "object") {
        const sorted = {};
        const keys = Object.keys(value).sort();
        for (const k of keys) {
            sorted[k] = value[k];
        }
        return sorted;
    }
    return value;
}
//# sourceMappingURL=checksum.js.map