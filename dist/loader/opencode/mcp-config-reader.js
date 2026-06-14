import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { buildProvenance } from "./provenance.js";
export function readMcpConfigs(params) {
    const { worktreeRoot, adapterVersion } = params;
    const configPath = join(worktreeRoot, "opencode.json");
    if (!existsSync(configPath)) {
        return { servers: [], sourcePath: configPath };
    }
    let raw;
    try {
        raw = readFileSync(configPath, "utf-8");
    }
    catch {
        return { servers: [], sourcePath: configPath };
    }
    let parsed;
    try {
        parsed = JSON.parse(raw);
    }
    catch {
        return { servers: [], sourcePath: configPath };
    }
    const mcp = parsed.mcp;
    if (mcp === undefined || mcp === null || typeof mcp !== "object") {
        return { servers: [], sourcePath: configPath };
    }
    const servers = [];
    for (const [serverId, serverConfig] of Object.entries(mcp)) {
        if (serverConfig === null || typeof serverConfig !== "object") {
            continue;
        }
        if (serverConfig.enabled === false) {
            continue;
        }
        const commandArray = serverConfig.command;
        if (!Array.isArray(commandArray) || commandArray.length === 0) {
            continue;
        }
        const command = String(commandArray[0]);
        const args = commandArray.slice(1).map(String);
        const requiredEnv = [];
        const env = serverConfig.environment;
        if (env !== undefined && env !== null && typeof env === "object") {
            for (const envKey of Object.keys(env)) {
                requiredEnv.push(envKey);
            }
        }
        servers.push({
            id: serverId,
            name: serverId,
            command,
            args,
            requiredEnv,
            provenance: buildProvenance({
                sourcePath: configPath,
                normalizedId: serverId,
                adapterVersion,
            }),
        });
    }
    return { servers, sourcePath: configPath };
}
//# sourceMappingURL=mcp-config-reader.js.map