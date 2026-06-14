import { homedir } from "node:os";
import { join, dirname } from "node:path";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
const PASEO_CONFIG_PATH = join(homedir(), ".paseo", "config.json");
function buildBonnieAcpEntry(worktreeRoot) {
    return {
        extends: "acp",
        label: "Bonnie Codes",
        enabled: true,
        command: ["bonnie", "acp", "--worktree", worktreeRoot],
    };
}
function removeStaticPaseoProviderSurface(provider) {
    const nextProvider = { ...provider };
    delete nextProvider["modes"];
    delete nextProvider["tools"];
    delete nextProvider["permissions"];
    return nextProvider;
}
function isJsonObject(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
function getObjectProperty(object, key) {
    const value = object[key];
    return isJsonObject(value) ? value : undefined;
}
function defaultWorktreeRoot() {
    return process.env["INIT_CWD"] ?? process.cwd();
}
export async function setupPaseo(configPath, worktreeRoot = defaultWorktreeRoot()) {
    const targetPath = configPath ?? PASEO_CONFIG_PATH;
    const configDir = dirname(targetPath);
    if (!existsSync(configDir)) {
        await mkdir(configDir, { recursive: true });
    }
    let existingConfig = {};
    if (existsSync(targetPath)) {
        try {
            const raw = await readFile(targetPath, "utf-8");
            const parsed = JSON.parse(raw);
            existingConfig = isJsonObject(parsed) ? parsed : {};
        }
        catch {
            existingConfig = {};
        }
    }
    const existingAgents = getObjectProperty(existingConfig, "agents") ?? {};
    const existingProviders = getObjectProperty(existingAgents, "providers") ?? {};
    const existingBonnieProvider = getObjectProperty(existingProviders, "bonnie");
    const bonnieAcpEntry = buildBonnieAcpEntry(worktreeRoot);
    const bonnieProvider = isJsonObject(existingBonnieProvider)
        ? { ...removeStaticPaseoProviderSurface(existingBonnieProvider), ...bonnieAcpEntry }
        : bonnieAcpEntry;
    const mergedConfig = {
        ...existingConfig,
        agents: {
            ...existingAgents,
            providers: {
                ...existingProviders,
                bonnie: bonnieProvider,
            },
        },
    };
    delete mergedConfig["providers"];
    await writeFile(targetPath, `${JSON.stringify(mergedConfig, null, 2)}\n`, "utf-8");
    process.stdout.write("Paseo configured. Bonnie Codes ACP provider added.\n");
}
//# sourceMappingURL=paseo.js.map