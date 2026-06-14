import { access, readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { z } from "zod";
const providerOptionsSchema = z.object({
    apiKey: z.string().optional(),
    baseURL: z.string().optional(),
    baseUrl: z.string().optional(),
});
const modelSchema = z.object({
    id: z.string().optional(),
    name: z.string().optional(),
});
const providerSchema = z.object({
    env: z.array(z.string()).optional(),
    id: z.string().optional(),
    name: z.string().optional(),
    options: providerOptionsSchema.optional(),
    models: z.record(z.string(), modelSchema).optional(),
});
const configSchema = z.object({
    provider: z.record(z.string(), providerSchema).optional(),
    disabled_providers: z.array(z.string()).optional(),
    enabled_providers: z.array(z.string()).optional(),
});
const DIRECT_CATALOG_PROVIDER_IDS = new Set(["opencode", "opencode-go"]);
export async function discoverOpenCodeBackedModels(options) {
    const envMap = options.envMap ?? process.env;
    const configPaths = options.configFilePaths ?? defaultOpenCodeConfigPaths(options.worktreeRoot);
    const configs = await readOpenCodeConfigs(configPaths);
    const byValue = new Map();
    for (const config of configs) {
        const providers = config.provider ?? {};
        const enabledProviders = config.enabled_providers !== undefined
            ? new Set(config.enabled_providers)
            : null;
        const disabledProviders = new Set(config.disabled_providers ?? []);
        for (const [providerKey, provider] of Object.entries(providers)) {
            const providerId = provider.id ?? providerKey;
            if (!isProviderEnabled(providerId, enabledProviders, disabledProviders)) {
                continue;
            }
            const baseUrl = resolveProviderBaseUrl(provider);
            if (baseUrl === null) {
                continue;
            }
            const envNames = provider.env ?? buildProviderEnvNames(providerId);
            if (!hasUsableCredential(provider, envNames, envMap)) {
                continue;
            }
            const models = provider.models ?? {};
            for (const [modelKey, model] of Object.entries(models)) {
                const modelId = model.id ?? modelKey;
                if (modelId.length === 0) {
                    continue;
                }
                const value = encodeModelValue(providerId, modelId);
                if (!byValue.has(value)) {
                    byValue.set(value, {
                        value,
                        providerId,
                        modelId,
                        name: model.name ?? value,
                        baseUrl,
                        envNames,
                        source: "opencode-config",
                    });
                }
            }
        }
    }
    if (options.includeCatalogModels !== false) {
        const catalog = options.catalog ?? await readModelsDevCatalog();
        const authStore = options.authStore ?? await readOpenCodeAuthStore();
        const disabledProviders = new Set(configs.flatMap((config) => config.disabled_providers ?? []));
        const enabledProviderLists = configs
            .map((config) => config.enabled_providers)
            .filter((providers) => providers !== undefined);
        const effectiveEnabledProviders = enabledProviderLists.length > 0
            ? new Set(enabledProviderLists[enabledProviderLists.length - 1])
            : null;
        for (const [providerId, provider] of Object.entries(catalog)) {
            if (!DIRECT_CATALOG_PROVIDER_IDS.has(providerId)) {
                continue;
            }
            if (!isProviderEnabled(providerId, effectiveEnabledProviders, disabledProviders)) {
                continue;
            }
            const baseUrl = resolveCatalogProviderBaseUrl(providerId, provider);
            if (baseUrl === null) {
                continue;
            }
            const envNames = provider.env ?? buildProviderEnvNames(providerId);
            if (!hasEnvValue(envNames, envMap) && !hasOpenCodeKeyCredential(authStore, providerId)) {
                continue;
            }
            for (const [modelKey, model] of Object.entries(provider.models ?? {})) {
                const modelId = model.id ?? modelKey;
                if (modelId.length === 0) {
                    continue;
                }
                const value = encodeModelValue(providerId, modelId);
                if (!byValue.has(value)) {
                    byValue.set(value, {
                        value,
                        providerId,
                        modelId,
                        name: model.name ?? value,
                        baseUrl,
                        envNames,
                        source: "opencode-catalog",
                    });
                }
            }
        }
    }
    return [...byValue.values()].sort((left, right) => left.value.localeCompare(right.value));
}
export async function resolveOpenCodeProviderEndpoint(providerId) {
    const configs = await readOpenCodeConfigs(defaultOpenCodeConfigPaths(process.cwd()));
    for (const config of configs) {
        const provider = config.provider?.[providerId];
        if (provider === undefined) {
            continue;
        }
        const baseUrl = resolveProviderBaseUrl(provider);
        if (baseUrl !== null) {
            return { providerId, baseUrl };
        }
    }
    const catalog = await readModelsDevCatalog();
    const provider = catalog[providerId];
    if (provider !== undefined && DIRECT_CATALOG_PROVIDER_IDS.has(providerId)) {
        const baseUrl = resolveCatalogProviderBaseUrl(providerId, provider);
        if (baseUrl !== null) {
            return { providerId, baseUrl };
        }
    }
    return null;
}
export async function resolveOpenCodeCredential(lookup) {
    const envMap = lookup.envMap ?? process.env;
    const configPaths = lookup.configFilePaths ?? defaultOpenCodeConfigPaths(process.cwd());
    const configs = await readOpenCodeConfigs(configPaths);
    for (const config of configs) {
        const provider = config.provider?.[lookup.providerId];
        if (provider === undefined) {
            continue;
        }
        const directApiKey = provider.options?.apiKey?.trim();
        if (directApiKey !== undefined && directApiKey.length > 0) {
            const envReference = parseEnvReference(directApiKey);
            if (envReference !== null) {
                const envValue = envMap[envReference]?.trim();
                if (envValue !== undefined && envValue.length > 0) {
                    return envValue;
                }
            }
            else {
                return directApiKey;
            }
        }
        const envNames = provider.env ?? buildProviderEnvNames(lookup.providerId);
        const envValue = resolveFromEnv(envNames, envMap);
        if (envValue !== null) {
            return envValue;
        }
    }
    const authStore = await readOpenCodeAuthStore();
    const authCredential = resolveOpenCodeAuthKey(lookup.providerId, authStore);
    if (authCredential !== null) {
        return authCredential;
    }
    return null;
}
export function encodeModelValue(providerId, modelId) {
    return `${providerId}/${modelId}`;
}
export function decodeModelValue(value) {
    const slashIndex = value.indexOf("/");
    if (slashIndex <= 0 || slashIndex === value.length - 1) {
        return null;
    }
    return {
        providerId: value.slice(0, slashIndex),
        modelId: value.slice(slashIndex + 1),
    };
}
function defaultOpenCodeConfigPaths(worktreeRoot) {
    return [
        join(worktreeRoot, ".opencode", "opencode.json"),
        join(homedir(), ".config", "opencode", "opencode.json"),
    ];
}
async function readOpenCodeConfigs(paths) {
    const configs = [];
    for (const filePath of paths) {
        const config = await readOpenCodeConfig(filePath);
        if (config !== null) {
            configs.push(config);
        }
    }
    return configs;
}
async function readOpenCodeConfig(filePath) {
    try {
        await access(filePath);
    }
    catch {
        return null;
    }
    try {
        const raw = await readFile(filePath, "utf-8");
        return configSchema.parse(JSON.parse(stripJsonc(raw)));
    }
    catch {
        return null;
    }
}
async function readModelsDevCatalog() {
    try {
        const response = await fetch("https://models.dev/api.json");
        if (!response.ok) {
            return {};
        }
        const parsed = await response.json();
        return parsed;
    }
    catch {
        return {};
    }
}
async function readOpenCodeAuthStore() {
    try {
        const raw = await readFile(join(homedir(), ".local", "share", "opencode", "auth.json"), "utf-8");
        const parsed = JSON.parse(raw);
        return parsed;
    }
    catch {
        return {};
    }
}
function resolveCatalogProviderBaseUrl(providerId, provider) {
    if (provider.api !== undefined && provider.api.trim().length > 0) {
        return provider.api.trim().replace(/\/$/, "");
    }
    if (providerId === "openai") {
        return "https://api.openai.com/v1";
    }
    return null;
}
function hasOpenCodeKeyCredential(authStore, providerId) {
    return resolveOpenCodeAuthKey(providerId, authStore) !== null;
}
function resolveOpenCodeAuthKey(providerId, authStore) {
    const providerAuth = authStore[providerId];
    const key = providerAuth?.key?.trim();
    if (key !== undefined && key.length > 0) {
        return key;
    }
    return null;
}
function isProviderEnabled(providerId, enabledProviders, disabledProviders) {
    if (enabledProviders !== null && !enabledProviders.has(providerId)) {
        return false;
    }
    return !disabledProviders.has(providerId);
}
function resolveProviderBaseUrl(provider) {
    const baseUrl = provider.options?.baseURL ?? provider.options?.baseUrl;
    if (baseUrl !== undefined && baseUrl.trim().length > 0) {
        return baseUrl.trim().replace(/\/$/, "");
    }
    return null;
}
function hasUsableCredential(provider, envNames, envMap) {
    const directApiKey = provider.options?.apiKey?.trim();
    if (directApiKey !== undefined && directApiKey.length > 0) {
        const envReference = parseEnvReference(directApiKey);
        return envReference === null || hasEnvValue([envReference], envMap);
    }
    return hasEnvValue(envNames, envMap);
}
function parseEnvReference(value) {
    if (value.startsWith("$") && value.length > 1) {
        return value.slice(1);
    }
    if (value.startsWith("env:") && value.length > 4) {
        return value.slice(4);
    }
    return null;
}
function hasEnvValue(envNames, envMap) {
    return resolveFromEnv(envNames, envMap) !== null;
}
function resolveFromEnv(envNames, envMap) {
    for (const envName of envNames) {
        const value = envMap[envName]?.trim();
        if (value !== undefined && value.length > 0) {
            return value;
        }
    }
    return null;
}
function buildProviderEnvNames(providerId) {
    const upperProvider = providerId.toUpperCase().replace(/-/g, "_");
    return [
        `${upperProvider}_API_KEY`,
        `${upperProvider}_TOKEN`,
        `${upperProvider}_CREDENTIALS`,
    ];
}
function stripJsonc(raw) {
    const withoutComments = raw
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/(^|[^:])\/\/.*$/gm, "$1");
    return withoutComments.replace(/,\s*([}\]])/g, "$1");
}
//# sourceMappingURL=opencode-model-discovery.js.map