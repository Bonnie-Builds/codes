import { resolveOpenCodeCredential } from "./opencode-model-discovery.js";
export function createEnvSecretResolver(envMap = process.env) {
    return {
        async resolveProviderCredential(request) {
            const envVarNames = request.requiredEnv.join(", ");
            const redactedSummary = `env:${request.credentialName} from [${envVarNames}]`;
            const handle = {
                providerId: request.providerId,
                credentialName: request.credentialName,
                source: "environment",
                redactedSummary,
            };
            const resolverConfig = {
                requiredEnv: request.requiredEnv,
                credentialName: request.credentialName,
                providerId: request.providerId,
                envMap,
            };
            return {
                ...handle,
                async getValue() {
                    return await resolveEnvValue(resolverConfig);
                },
            };
        },
    };
}
async function resolveEnvValue(config) {
    process.stderr.write(`[credential-resolver] looking for ${config.requiredEnv.join(", ")} for ${config.credentialName} (provider=${config.providerId})
`);
    for (const envVar of config.requiredEnv) {
        const value = config.envMap[envVar];
        if (value !== undefined && value.length > 0) {
            return value;
        }
    }
    process.stderr.write(`[credential-resolver] env vars not set, trying config store...
`);
    try {
        const { loadConfig } = await import("../auth/token-store.js");
        const bonnieConfig = await loadConfig();
        const providerApiKey = bonnieConfig.providers?.[config.providerId]?.apiKey;
        if (providerApiKey !== undefined && providerApiKey.trim().length > 0) {
            return providerApiKey.trim();
        }
        if (config.requiredEnv.includes("BONNIE_INFERENCE_TOKEN") ||
            config.requiredEnv.includes("BONNIE_INFERENCE_API_KEY")) {
            if (bonnieConfig.inference?.apiKey !== undefined &&
                bonnieConfig.inference.apiKey.trim().length > 0) {
                return bonnieConfig.inference.apiKey.trim();
            }
            if (bonnieConfig.token !== undefined &&
                bonnieConfig.token.trim().length > 0) {
                return bonnieConfig.token.trim();
            }
        }
    }
    catch {
    }
    const openCodeCredential = await resolveOpenCodeCredential({
        providerId: config.providerId,
        envMap: config.envMap,
    });
    if (openCodeCredential !== null) {
        return openCodeCredential;
    }
    process.stderr.write(`[credential-resolver] config store returned no token
`);
    const envVarList = config.requiredEnv.join(", ");
    throw new Error(`Credential "${config.credentialName}" not found for provider "${config.providerId}". ` +
        `Required environment variables (${envVarList}) are not set.`);
}
//# sourceMappingURL=credential-resolver.js.map