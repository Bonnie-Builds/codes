import { join, dirname } from "node:path";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
const VSCODE_MCP_PATH = join(process.cwd(), ".vscode", "mcp.json");
const BONNIE_MCP_ENTRY = {
    servers: {
        "bonnie-codes": {
            type: "stdio",
            command: "bonnie",
            args: ["mcp"],
        },
    },
};
export async function setupVscode(configPath) {
    const targetPath = configPath ?? VSCODE_MCP_PATH;
    const configDir = dirname(targetPath);
    if (!existsSync(configDir)) {
        await mkdir(configDir, { recursive: true });
    }
    let existingConfig = {};
    if (existsSync(targetPath)) {
        try {
            const raw = await readFile(targetPath, "utf-8");
            existingConfig = JSON.parse(raw);
        }
        catch {
            existingConfig = {};
        }
    }
    const mergedConfig = {
        ...existingConfig,
        servers: {
            ...(existingConfig.servers ?? {}),
            ...BONNIE_MCP_ENTRY.servers,
        },
    };
    await writeFile(targetPath, `${JSON.stringify(mergedConfig, null, 2)}\n`, "utf-8");
    process.stdout.write("Manual VS Code MCP config written to .vscode/mcp.json. " +
        "For the supported launch path, install the Bonnie Codes VS Code extension .vsix; " +
        "this file-based setup is a lower-level fallback only.\n");
}
//# sourceMappingURL=vscode.js.map