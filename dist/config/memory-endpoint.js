export const PRODUCTION_MEMORY_ENDPOINT = "https://memory.bonniebuilds.com";
export function normalizeMemoryEndpointUrl(value) {
    const trimmed = value.trim().replace(/\/+$/, "");
    if (trimmed.length === 0) {
        return null;
    }
    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
            return null;
        }
        return trimmed;
    }
    catch {
        return null;
    }
}
//# sourceMappingURL=memory-endpoint.js.map