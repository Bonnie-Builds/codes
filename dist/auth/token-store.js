import { readFile, writeFile, mkdir, access } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
const CONFIG_DIR = join(homedir(), ".bonnie");
const CONFIG_FILE = join(CONFIG_DIR, "config.json");
const LEGACY_AUTH_FILE = join(CONFIG_DIR, "auth.json");
const CONFIG_VERSION = 1;
export async function loadConfig() {
    const existing = await tryReadConfig(CONFIG_FILE);
    if (existing !== null) {
        return existing;
    }
    const legacyToken = await tryReadLegacyToken();
    if (legacyToken !== null) {
        const config = {
            version: CONFIG_VERSION,
            token: legacyToken,
            trustedRepos: [],
        };
        await saveConfig(config);
        return config;
    }
    return {
        version: CONFIG_VERSION,
        trustedRepos: [],
    };
}
export async function loadToken() {
    const config = await loadConfig();
    return config.token ?? null;
}
export async function saveToken(token) {
    const config = await loadConfig();
    config.token = token;
    await saveConfig(config);
}
export async function deleteToken() {
    const config = await loadConfig();
    delete config.token;
    await saveConfig(config);
}
export async function isRepoTrusted(absolutePath) {
    const config = await loadConfig();
    return config.trustedRepos.includes(absolutePath);
}
export async function trustRepo(absolutePath) {
    const config = await loadConfig();
    if (!config.trustedRepos.includes(absolutePath)) {
        config.trustedRepos.push(absolutePath);
        await saveConfig(config);
    }
}
export async function loadInferenceConfig() {
    const config = await loadConfig();
    return config.inference;
}
export async function loadMemoryConfig() {
    const config = await loadConfig();
    if (config.memory?.endpointUrl !== undefined) {
        return config.memory;
    }
    if (config.defaultMemoryEndpoint !== undefined) {
        return {
            mode: config.memory?.mode ?? "cloud",
            endpointUrl: config.defaultMemoryEndpoint,
        };
    }
    if (config.memory !== undefined) {
        return config.memory;
    }
    return undefined;
}
export async function saveMemoryEndpointConfig(options) {
    const config = await loadConfig();
    config.memory = {
        ...(config.memory ?? {}),
        mode: options.mode,
        endpointUrl: options.endpointUrl,
    };
    await saveConfig(config);
}
export function getConfigDir() {
    return CONFIG_DIR;
}
async function tryReadConfig(filePath) {
    try {
        await access(filePath);
    }
    catch {
        return null;
    }
    try {
        const raw = await readFile(filePath, "utf-8");
        const parsed = JSON.parse(raw);
        if (!isBonnieConfig(parsed)) {
            return null;
        }
        return parsed;
    }
    catch {
        return null;
    }
}
async function tryReadLegacyToken() {
    try {
        await access(LEGACY_AUTH_FILE);
    }
    catch {
        return null;
    }
    try {
        const raw = await readFile(LEGACY_AUTH_FILE, "utf-8");
        const parsed = JSON.parse(raw);
        if (typeof parsed === "object" &&
            parsed !== null &&
            typeof parsed["token"] === "string") {
            const token = parsed["token"]?.trim();
            if (token !== undefined && token.length > 0) {
                return token;
            }
        }
        return null;
    }
    catch {
        return null;
    }
}
async function saveConfig(config) {
    try {
        await mkdir(CONFIG_DIR, { recursive: true });
    }
    catch {
    }
    const json = JSON.stringify(config, null, 2);
    await writeFile(CONFIG_FILE, json, {
        encoding: "utf-8",
        mode: 0o600,
    });
}
function isBonnieConfig(value) {
    if (typeof value !== "object" || value === null) {
        return false;
    }
    const record = value;
    return typeof record["version"] === "number" && Array.isArray(record["trustedRepos"]);
}
//# sourceMappingURL=token-store.js.map