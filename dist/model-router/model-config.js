import { loadConfig } from "../auth/token-store.js";
import { discoverOpenCodeBackedModels, resolveOpenCodeProviderEndpoint, } from "./opencode-model-discovery.js";
const DEFAULT_PROVIDER_ID = "bonnie-inference";
const DEFAULT_BASE_URL = "https://inference.bonniebuilds.com/v1";
const DEFAULT_MODEL_NAME = "qwen3.6-35b-a3b";
const DEFAULT_MODEL_VALUE = `${DEFAULT_PROVIDER_ID}/${DEFAULT_MODEL_NAME}`;
export async function resolveModelConfig() {
    let modelName = process.env["BONNIE_MODEL_NAME"] ?? undefined;
    let baseUrl = process.env["BONNIE_INFERENCE_URL"] ?? undefined;
    if (modelName === undefined || baseUrl === undefined) {
        try {
            const config = await loadConfig();
            if (config.inference !== undefined) {
                if (modelName === undefined && config.inference.modelName.length > 0) {
                    modelName = config.inference.modelName;
                }
                if (baseUrl === undefined && config.inference.baseUrl.length > 0) {
                    baseUrl = config.inference.baseUrl;
                }
            }
        }
        catch {
        }
    }
    return {
        providerId: DEFAULT_PROVIDER_ID,
        modelName: modelName ?? DEFAULT_MODEL_NAME,
        baseUrl: baseUrl ?? DEFAULT_BASE_URL,
        streaming: true,
    };
}
export async function resolveModelConfigForProvider(providerId) {
    if (providerId === DEFAULT_PROVIDER_ID) {
        return await resolveModelConfig();
    }
    const envPrefix = providerId.toUpperCase().replace(/-/g, "_");
    let baseUrl = process.env[`${envPrefix}_BASE_URL`] ?? undefined;
    let streaming = readBooleanEnv(process.env[`${envPrefix}_STREAMING`]);
    if (baseUrl === undefined || streaming === undefined) {
        try {
            const config = await loadConfig();
            const providerConfig = config.providers?.[providerId];
            if (providerConfig !== undefined) {
                if (baseUrl === undefined && providerConfig.baseUrl.length > 0) {
                    baseUrl = providerConfig.baseUrl;
                }
                if (streaming === undefined) {
                    streaming = providerConfig.streaming;
                }
            }
        }
        catch {
        }
    }
    if (baseUrl === undefined) {
        const openCodeEndpoint = await resolveOpenCodeProviderEndpoint(providerId);
        if (openCodeEndpoint !== null) {
            baseUrl = openCodeEndpoint.baseUrl;
        }
    }
    if (baseUrl === undefined) {
        throw new Error(`Provider endpoint not configured for provider "${providerId}". ` +
            `Set ${envPrefix}_BASE_URL or ~/.bonnie/config.json providers.${providerId}.baseUrl.`);
    }
    return {
        providerId,
        modelName: "",
        baseUrl,
        streaming: streaming ?? true,
    };
}
export async function discoverAvailableModelOptions(worktreeRoot, envMap = process.env) {
    const bonnieConfig = await resolveModelConfig();
    const bonnieOption = {
        value: `${bonnieConfig.providerId}/${bonnieConfig.modelName}`,
        providerId: bonnieConfig.providerId,
        modelId: bonnieConfig.modelName,
        name: `Bonnie Inference (${bonnieConfig.modelName})`,
        source: "bonnie-inference",
    };
    const openCodeModels = await discoverOpenCodeBackedModels({
        worktreeRoot,
        envMap,
    });
    return [
        bonnieOption,
        ...openCodeModels.map((model) => ({
            value: model.value,
            providerId: model.providerId,
            modelId: model.modelId,
            name: model.name,
            source: model.source,
        })),
    ];
}
export function defaultModelValue() {
    return DEFAULT_MODEL_VALUE;
}
function readBooleanEnv(value) {
    if (value === undefined) {
        return undefined;
    }
    if (value === "true") {
        return true;
    }
    if (value === "false") {
        return false;
    }
    return undefined;
}
//# sourceMappingURL=model-config.js.map