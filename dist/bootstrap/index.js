import { access, mkdir, writeFile, cp, readFile, } from "node:fs/promises";
import { join, resolve, dirname } from "node:path";
import { existsSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { BUILTIN_MANIFEST } from "../loader/builtin-manifest.js";
import { needsMigration, migrateFromHarness } from "./migrate.js";
const BONNIE_DIR = ".bonnie";
const BONNIE_MEMORY_PALACE = "bonnie-functional-architecture";
const README_CONTENT = `# Bonnie Project Configuration

This directory contains Bonnie Codes project configuration.

## Safe to Commit

The following files are safe to commit and should be shared with your team:

- \`project.json\` — Project-level Bonnie configuration (memory mode, agent/skill overrides, client compatibility hints)
- \`agents/\` — Shared agent profiles
- \`skills/\` — Shared skill definitions
- \`overrides/\` — Environment-specific config patches
- This file (\`README.md\`)

## DO NOT Commit

The following are automatically ignored by \`.gitignore\`:

- \`local/\` — Machine-specific overrides and state
- \`cache/\` — Downloaded tooling and package caches
- \`generated/\` — Generated artifacts and compiled outputs
- Any file with "secrets" in the name
- SQLite database files (Chroma, knowledge graph)
- Graphify output files

## Privacy

Bonnie Cloud Memory stores derived knowledge from your codebase —
including graph structures, vector embeddings, knowledge graphs, and
bounded code citations (up to 2,000 characters each, 20 per query).
Full source files are never stored in Bonnie cloud memory.
`;
const VENDOR_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "vendor");
export function isBootstrapped(worktreeRoot) {
    return existsSync(join(worktreeRoot, BONNIE_DIR, "project.json"));
}
export async function bootstrap(worktreeRoot) {
    const timestamp = new Date().toISOString();
    const warnings = [];
    if (needsMigration(worktreeRoot)) {
        const migrationReceipt = await migrateFromHarness(worktreeRoot);
        warnings.push(`Auto-migrated from .bonnie/harness.json: ${migrationReceipt.agentCount} agents, ` +
            `${migrationReceipt.skillCount} skills, ${migrationReceipt.mcpServerCount} MCP servers.`);
        warnings.push(...migrationReceipt.warnings);
        return {
            timestamp,
            worktreeRoot,
            graphifyStatus: "skipped",
            mempalaceStatus: "skipped",
            manifestChecksum: "",
            agentCount: migrationReceipt.agentCount,
            warnings,
        };
    }
    const bonniePath = join(worktreeRoot, BONNIE_DIR);
    await mkdir(bonniePath, { recursive: true });
    await updateGitignore(bonniePath, worktreeRoot, warnings);
    const graphifyStatus = "skipped";
    const mempalaceStatus = "skipped";
    const projectConfig = {
        version: "1",
        projectId: generateProjectId(worktreeRoot),
        displayName: extractRepoName(worktreeRoot),
        memory: {
            mode: "cloud",
        },
        agents: {
            allowlist: BUILTIN_MANIFEST.agents.map((a) => a.id),
        },
        clientCompatibility: {},
    };
    const projectConfigContent = JSON.stringify(projectConfig, null, 2);
    const projectConfigPath = join(bonniePath, "project.json");
    await writeFile(projectConfigPath, projectConfigContent, "utf-8");
    const readmePath = join(bonniePath, "README.md");
    await writeFile(readmePath, README_CONTENT, "utf-8");
    return {
        timestamp,
        worktreeRoot,
        graphifyStatus,
        mempalaceStatus,
        manifestChecksum: createHash("sha256").update(projectConfigContent).digest("hex"),
        agentCount: BUILTIN_MANIFEST.agents.length,
        warnings,
    };
}
const GITIGNORE_NEGATED_PATTERN = `# Bonnie project directory — committed files allowlisted, everything else ignored
/.bonnie/
!/.bonnie/project.json
!/.bonnie/README.md
!/.bonnie/agents/
!/.bonnie/agents/**
!/.bonnie/skills/
!/.bonnie/skills/**
!/.bonnie/overrides/
!/.bonnie/overrides/**
`;
async function updateGitignore(_bonniePath, worktreeRoot, warnings) {
    const gitignorePath = join(worktreeRoot, ".gitignore");
    try {
        await access(gitignorePath);
        const current = await readFile(gitignorePath, "utf-8");
        const lines = current.split(/\r?\n/);
        const filtered = lines.filter((line) => {
            const trimmed = line.trim();
            return trimmed !== ".bonnie/" && trimmed !== "# Bonnie harness local state" && trimmed !== "# Bonnie harness";
        });
        const alreadyPresent = filtered.some((line) => line.trim() === "# Bonnie project directory — committed files allowlisted, everything else ignored");
        if (alreadyPresent) {
            return;
        }
        const updated = filtered.join("\n") + "\n\n" + GITIGNORE_NEGATED_PATTERN;
        await writeFile(gitignorePath, updated, "utf-8");
    }
    catch {
        try {
            await writeFile(gitignorePath, GITIGNORE_NEGATED_PATTERN, "utf-8");
        }
        catch {
            warnings.push("Could not create .gitignore — .bonnie/ files may be committed.");
        }
    }
}
async function installGraphify(worktreeRoot, warnings) {
    const targetScript = join(worktreeRoot, "scripts", "graphify-scope.mjs");
    const targetConfig = join(worktreeRoot, "graphify-scopes.json");
    const shippedScript = join(VENDOR_DIR, "graphify-scope.mjs");
    const shippedConfig = join(VENDOR_DIR, "graphify-scopes.json");
    try {
        await access(targetScript);
    }
    catch {
        try {
            await mkdir(join(worktreeRoot, "scripts"), { recursive: true });
            await cp(shippedScript, targetScript);
        }
        catch {
            warnings.push(`Graphify script not available (${shippedScript})`);
            return "unavailable";
        }
    }
    try {
        await access(targetConfig);
        const current = await readFile(targetConfig, "utf-8");
        if (!isBonnieProjectRoot(worktreeRoot) && isBonnieSpecificGraphifyConfig(current)) {
            await writeGenericGraphifyConfig(targetConfig);
            warnings.push("Replaced legacy Bonnie-specific graphify-scopes.json with a generic project scope.");
        }
    }
    catch {
        try {
            if (isBonnieProjectRoot(worktreeRoot)) {
                await cp(shippedConfig, targetConfig);
            }
            else {
                await writeGenericGraphifyConfig(targetConfig);
            }
        }
        catch {
            try {
                await writeGenericGraphifyConfig(targetConfig);
            }
            catch {
                warnings.push("Could not create graphify-scopes.json");
            }
        }
    }
    return "initialized";
}
async function installMemPalace(worktreeRoot, warnings) {
    const targetDir = join(worktreeRoot, "mempalace");
    const shippedDir = join(VENDOR_DIR, "mempalace");
    const targetCli = join(targetDir, "__main__.py");
    const targetInit = join(targetDir, "__init__.py");
    const shippedCli = join(shippedDir, "__main__.py");
    const shippedInit = join(shippedDir, "__init__.py");
    try {
        await access(targetCli);
    }
    catch {
        try {
            await mkdir(targetDir, { recursive: true });
            await cp(shippedCli, targetCli);
        }
        catch {
            warnings.push(`MemPalace CLI not available (${shippedCli})`);
            return "unavailable";
        }
    }
    try {
        await access(targetInit);
    }
    catch {
        try {
            await cp(shippedInit, targetInit);
        }
        catch {
            await writeFile(targetInit, "", "utf-8");
        }
    }
    return hasProjectMemPalace(worktreeRoot) ? "initialized" : "skipped";
}
function writeGenericGraphifyConfig(targetConfig) {
    return writeFile(targetConfig, JSON.stringify({
        version: 2,
        description: "Generic project Graphify scopes created by the Bonnie harness.",
        generatedOutputPolicy: {
            scopeOutputPattern: "graphify-scopes/<scope>/graphify-out/",
            mergeOutputPattern: ".graphify-tmp/",
            commitGeneratedGraphs: false,
        },
        scopes: [
            {
                name: "project",
                type: "navigation",
                description: "Generic project source and documentation scope.",
                purpose: "Navigate this repository without importing Bonnie-specific architecture assumptions.",
                architectureQuestion: "How is this project structured?",
                paths: ["src/**", "app/**", "apps/**", "packages/**", "docs/**", "server/**", "convex/**"],
            },
        ],
    }, null, 2), "utf-8");
}
async function ensureGraphifyGraphs(worktreeRoot, warnings) {
    const scriptPath = join(worktreeRoot, "scripts", "graphify-scope.mjs");
    const configuredScopes = await readConfiguredGraphifyScopeNames(worktreeRoot, warnings);
    if (!existsSync(scriptPath) || configuredScopes.length === 0) {
        return;
    }
    const scopesNeedingInitialBuild = configuredScopes.filter((scopeName) => !existsSync(join(worktreeRoot, "graphify-scopes", scopeName)));
    const scopesNeedingExplicitRepair = configuredScopes.filter((scopeName) => (existsSync(join(worktreeRoot, "graphify-scopes", scopeName)) &&
        !existsSync(join(worktreeRoot, "graphify-scopes", scopeName, "graphify-out", "graph.json"))));
    for (const scopeName of scopesNeedingExplicitRepair) {
        warnings.push(`Graphify scope '${scopeName}' has an output directory but no graph.json; leaving it untouched. Use graphify_scope_build for explicit repair.`);
    }
    if (scopesNeedingInitialBuild.length === 0) {
        return;
    }
    for (const scopeName of scopesNeedingInitialBuild) {
        try {
            await runGraphifyScopeBuild(worktreeRoot, scopeName);
        }
        catch (error) {
            warnings.push(`Could not build Graphify scope '${scopeName}': ${errorToMessage(error)}`);
        }
    }
}
async function readConfiguredGraphifyScopeNames(worktreeRoot, warnings) {
    const configPath = join(worktreeRoot, "graphify-scopes.json");
    if (!existsSync(configPath)) {
        return [];
    }
    try {
        const parsed = JSON.parse(await readFile(configPath, "utf-8"));
        const scopes = parsed.scopes;
        if (!Array.isArray(scopes)) {
            warnings.push("graphify-scopes.json does not contain a scopes array.");
            return [];
        }
        return scopes
            .map((scope) => scope.name)
            .filter((name) => typeof name === "string" && name.trim().length > 0);
    }
    catch (error) {
        warnings.push(`Could not read graphify-scopes.json: ${errorToMessage(error)}`);
        return [];
    }
}
function runGraphifyScopeBuild(worktreeRoot, scopeName) {
    return new Promise((resolveBuild, rejectBuild) => {
        const child = spawn(process.execPath, ["scripts/graphify-scope.mjs", "build", "--scopes", scopeName, "--no-cluster"], {
            cwd: worktreeRoot,
            stdio: ["ignore", "pipe", "pipe"],
            env: process.env,
        });
        let stderr = "";
        child.stdout?.on("data", () => {
        });
        child.stderr?.on("data", (chunk) => {
            stderr += chunk.toString("utf-8");
        });
        child.on("error", rejectBuild);
        child.on("close", (code) => {
            if (code === 0) {
                resolveBuild();
                return;
            }
            rejectBuild(new Error(stderr.trim() || `graphify-scope build exited with code ${String(code)}`));
        });
    });
}
function errorToMessage(error) {
    return error instanceof Error ? error.message : "unknown error";
}
function isBonnieSpecificGraphifyConfig(contents) {
    return contents.includes("Named Graphify architecture lenses for Bonnie") ||
        contents.includes("\"bonnie-active-ux\"") ||
        contents.includes("\"workspace-chat\"");
}
function hasProjectMemPalace(worktreeRoot) {
    const mempalaceRoot = join(worktreeRoot, "mempalace");
    if (!existsSync(mempalaceRoot)) {
        return false;
    }
    try {
        for (const entry of readdirSync(mempalaceRoot, { withFileTypes: true })) {
            if (!entry.isDirectory()) {
                continue;
            }
            if (entry.name === BONNIE_MEMORY_PALACE && !isBonnieProjectRoot(worktreeRoot)) {
                continue;
            }
            if (existsSync(join(mempalaceRoot, entry.name, "export", "mempalace_drawers.jsonl"))) {
                return true;
            }
        }
    }
    catch {
        return false;
    }
    return false;
}
function isBonnieProjectRoot(worktreeRoot) {
    return existsSync(join(worktreeRoot, "packages", "bonnie-codes")) &&
        existsSync(join(worktreeRoot, "apps", "bonnie"));
}
function generateProjectId(worktreeRoot) {
    const hash = createHash("sha256")
        .update(worktreeRoot)
        .digest("hex")
        .slice(0, 12);
    return `proj_${hash}`;
}
function extractRepoName(worktreeRoot) {
    const parts = worktreeRoot.split("/");
    return parts[parts.length - 1] ?? "unknown";
}
//# sourceMappingURL=index.js.map