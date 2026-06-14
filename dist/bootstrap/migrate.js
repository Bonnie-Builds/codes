import { readFile, rename, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { existsSync } from "node:fs";
import { createHash } from "node:crypto";
const BONNIE_DIR = ".bonnie";
const readmeContent = `# Bonnie Project Configuration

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
export function needsMigration(worktreeRoot) {
    const bonniePath = join(worktreeRoot, BONNIE_DIR);
    const harnessPath = join(bonniePath, "harness.json");
    const projectPath = join(bonniePath, "project.json");
    return existsSync(harnessPath) && !existsSync(projectPath);
}
export async function migrateFromHarness(worktreeRoot) {
    const warnings = [];
    const bonniePath = join(worktreeRoot, BONNIE_DIR);
    const harnessPath = join(bonniePath, "harness.json");
    const projectPath = join(bonniePath, "project.json");
    let rawContent;
    try {
        rawContent = await readFile(harnessPath, "utf-8");
    }
    catch (err) {
        throw new Error(`Cannot read harness.json at ${harnessPath}: ${String(err)}`);
    }
    let harness;
    try {
        harness = JSON.parse(rawContent);
    }
    catch (err) {
        throw new Error(`Invalid JSON in harness.json at ${harnessPath}: ${String(err)}`);
    }
    const agents = harness.agents ?? [];
    const skills = harness.skills ?? [];
    const mcpServers = harness.mcpServers ?? [];
    const agentsDir = join(bonniePath, "agents");
    await mkdir(agentsDir, { recursive: true });
    for (const agent of agents) {
        const agentFilePath = join(agentsDir, `${agent.id}.json`);
        const agentContent = JSON.stringify({
            id: agent.id,
            name: agent.name || agent.id,
            description: agent.description || "",
            role: agent.role || "primary",
            skillIds: agent.skillIds ?? [],
            subagentIds: agent.subagentIds ?? [],
            modelOverride: agent.modelOverride,
        }, null, 2);
        await writeFile(agentFilePath, agentContent, "utf-8");
    }
    if (skills.length > 0) {
        const skillsDir = join(bonniePath, "skills");
        await mkdir(skillsDir, { recursive: true });
        for (const skill of skills) {
            const skillFilePath = join(skillsDir, `${skill.id}.json`);
            const skillContent = JSON.stringify({
                id: skill.id,
                name: skill.name || skill.id,
                content: skill.content || "",
                agentIds: skill.agentIds ?? [],
            }, null, 2);
            await writeFile(skillFilePath, skillContent, "utf-8");
        }
    }
    if (mcpServers.length > 0) {
        const overridesDir = join(bonniePath, "overrides");
        await mkdir(overridesDir, { recursive: true });
        const mcpOverridesPath = join(overridesDir, "mcp.json");
        const mcpContent = JSON.stringify({ mcpServers }, null, 2);
        await writeFile(mcpOverridesPath, mcpContent, "utf-8");
    }
    const projectConfig = {
        version: "1",
        projectId: generateProjectId(worktreeRoot),
        displayName: extractRepoName(worktreeRoot),
        memory: {
            mode: "local",
        },
        agents: {
            allowlist: agents.map((a) => a.id),
            overrides: {},
        },
        skills: {
            allowlist: skills.length > 0 ? skills.map((s) => s.id) : undefined,
            overrides: {},
        },
        clientCompatibility: {},
    };
    await writeFile(projectPath, JSON.stringify(projectConfig, null, 2), "utf-8");
    const readmePath = join(bonniePath, "README.md");
    await writeFile(readmePath, readmeContent, "utf-8");
    const deprecatedPath = join(bonniePath, "harness.json.deprecated");
    await rename(harnessPath, deprecatedPath);
    warnings.push("Renamed .bonnie/harness.json to .bonnie/harness.json.deprecated. " +
        "You can remove this file once you've verified the migration.");
    return {
        migrated: true,
        projectConfigPath: projectPath,
        agentCount: agents.length,
        skillCount: skills.length,
        mcpServerCount: mcpServers.length,
        warnings,
    };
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
//# sourceMappingURL=migrate.js.map