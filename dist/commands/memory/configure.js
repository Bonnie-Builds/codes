import { saveMemoryEndpointConfig } from "../../auth/token-store.js";
import { normalizeMemoryEndpointUrl } from "../../config/memory-endpoint.js";
export async function configureMemoryEndpoint(options) {
    const endpointUrl = normalizeMemoryEndpointUrl(options.endpointUrl);
    if (endpointUrl === null) {
        process.stderr.write("Error: --endpoint must be a valid http(s) URL, for example `https://memory.bonniebuilds.com` or `http://127.0.0.1:7391`.\n");
        process.exit(1);
    }
    const mode = options.mode ?? inferMode(endpointUrl);
    await saveMemoryEndpointConfig({ endpointUrl, mode });
    process.stdout.write("Memory endpoint configured.\n" +
        `  Mode: ${mode}\n` +
        `  Endpoint: ${endpointUrl}\n` +
        "Saved to ~/.bonnie/config.json.\n" +
        "Next: run the memory health tool or `bonnie index --repo <repo-id>` to verify the configured endpoint.\n");
}
function inferMode(endpointUrl) {
    const parsed = new URL(endpointUrl);
    if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
        return "self_hosted";
    }
    return "cloud";
}
//# sourceMappingURL=configure.js.map