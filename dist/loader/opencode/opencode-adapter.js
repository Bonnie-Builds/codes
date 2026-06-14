import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { normalizeAgentFile } from "./agent-normalizer.js";
import { normalizeCommandFile } from "./command-normalizer.js";
import { normalizeSkillFile } from "./skill-normalizer.js";
import { readMcpConfigs } from "./mcp-config-reader.js";
import { readRepoRules } from "./repo-rules-reader.js";
import { bundleDocs } from "./docs-bundler.js";
const ADAPTER_VERSION = "1.0.0";
const OPENCODE_SEARCH_PATHS = [
    ".opencode",
    "packages/opencode-agents/.opencode",
];
export class OpenCodeAdapter {
    sourceFormat = "opencode";
    adapterVersion = ADAPTER_VERSION;
    async load(worktreeRoot) {
        const base = this.resolveOpenCodeDir(worktreeRoot);
        if (base === null) {
            console.warn(`[OpenCodeAdapter] No .opencode directory found under ${worktreeRoot}. ` +
                `Searched: ${OPENCODE_SEARCH_PATHS.map((p) => join(worktreeRoot, p)).join(", ")}`);
            const repoRules = readRepoRules(worktreeRoot);
            return this.buildManifest(worktreeRoot, {
                agents: [],
                skills: [],
                commands: [],
                mcpServers: [],
            });
        }
        const agents = this.loadAgents(base);
        const skills = this.loadSkills(base);
        const commands = this.loadCommands(base);
        const { servers: mcpServers } = readMcpConfigs({
            worktreeRoot: base,
            adapterVersion: ADAPTER_VERSION,
        });
        const repoRules = readRepoRules(worktreeRoot);
        this.bundleDocsIntoManifest(base, agents, skills);
        this.crossLink(agents, skills, commands);
        return this.buildManifest(worktreeRoot, {
            agents,
            skills,
            commands,
            mcpServers,
        });
    }
    resolveOpenCodeDir(worktreeRoot) {
        for (const relativePath of OPENCODE_SEARCH_PATHS) {
            const candidate = join(worktreeRoot, relativePath);
            if (existsSync(candidate)) {
                return candidate;
            }
        }
        return null;
    }
    loadAgents(base) {
        const profiles = [];
        const allMdFiles = [
            ...this.walkMdFilesIfExists(join(base, "agent")),
            ...this.walkMdFilesIfExists(join(base, "agents")),
        ];
        for (const filePath of allMdFiles) {
            if (filePath.replace(/\\/g, "/").includes("/skills/")) {
                continue;
            }
            let content;
            try {
                content = readFileSync(filePath, "utf-8");
            }
            catch {
                console.warn(`[OpenCodeAdapter] Cannot read agent file: ${filePath}`);
                continue;
            }
            const profile = normalizeAgentFile({
                filePath,
                content,
                adapterVersion: ADAPTER_VERSION,
            });
            if (profile === null) {
                console.warn(`[OpenCodeAdapter] Skipping malformed agent file: ${filePath}`);
                continue;
            }
            profiles.push(profile);
        }
        return profiles;
    }
    loadSkills(base) {
        const agentDir = join(base, "agent");
        const specs = [];
        if (!existsSync(agentDir)) {
            return specs;
        }
        const allMdFiles = this.walkMdFilesIfExists(agentDir);
        for (const filePath of allMdFiles) {
            if (!filePath.replace(/\\/g, "/").includes("/skills/")) {
                continue;
            }
            let content;
            try {
                content = readFileSync(filePath, "utf-8");
            }
            catch {
                console.warn(`[OpenCodeAdapter] Cannot read skill file: ${filePath}`);
                continue;
            }
            const spec = normalizeSkillFile({
                filePath,
                content,
                adapterVersion: ADAPTER_VERSION,
            });
            if (spec === null) {
                console.warn(`[OpenCodeAdapter] Skipping malformed skill file: ${filePath}`);
                continue;
            }
            specs.push(spec);
        }
        return specs;
    }
    loadCommands(base) {
        const commandDir = join(base, "command");
        const specs = [];
        if (!existsSync(commandDir)) {
            return specs;
        }
        const mdFiles = this.walkMdFiles(commandDir);
        for (const filePath of mdFiles) {
            let content;
            try {
                content = readFileSync(filePath, "utf-8");
            }
            catch {
                console.warn(`[OpenCodeAdapter] Cannot read command file: ${filePath}`);
                continue;
            }
            const spec = normalizeCommandFile({
                filePath,
                content,
                adapterVersion: ADAPTER_VERSION,
            });
            if (spec === null) {
                console.warn(`[OpenCodeAdapter] Skipping malformed command file: ${filePath}`);
                continue;
            }
            specs.push(spec);
        }
        return specs;
    }
    bundleDocsIntoManifest(base, agents, skills) {
        const docsRoot = join(base, "docs");
        if (!existsSync(docsRoot)) {
            return;
        }
        const agentIds = new Set(agents.map((a) => a.id));
        const skillIds = new Set(skills.map((s) => s.id));
        const bundle = bundleDocs({ docsRoot, knownAgentIds: agentIds, knownSkillIds: skillIds });
        for (const agent of agents) {
            const docs = bundle.agentDocs.get(agent.id);
            if (docs && docs.length > 0) {
                const docsContent = docs
                    .map((d) => `## Docs: ${d.relativePath}\n\n${d.content}`)
                    .join("\n\n---\n\n");
                agent.description = [agent.description, docsContent]
                    .filter(Boolean)
                    .join("\n\n");
            }
        }
        for (const skill of skills) {
            const docs = bundle.skillDocs.get(skill.id);
            if (docs && docs.length > 0) {
                const docsContent = docs
                    .map((d) => `## Docs: ${d.relativePath}\n\n${d.content}`)
                    .join("\n\n---\n\n");
                skill.content = [skill.content, docsContent]
                    .filter(Boolean)
                    .join("\n\n");
            }
        }
    }
    crossLink(agents, skills, commands) {
        for (const agent of agents) {
            const sourcePath = agent.provenance.sourcePath.replace(/\\/g, "/");
            const subMatch = sourcePath.match(/\/agent\/([^/]+)\/subagents\//);
            if (subMatch) {
                const parentId = subMatch[1];
                const parent = agents.find((a) => a.id === parentId);
                if (parent && !parent.subagentIds.includes(agent.id)) {
                    parent.subagentIds.push(agent.id);
                }
            }
        }
        for (const skill of skills) {
            for (const agentId of skill.agentIds) {
                const agent = agents.find((a) => a.id === agentId);
                if (agent && !agent.skillIds.includes(skill.id)) {
                    agent.skillIds.push(skill.id);
                }
            }
        }
        void commands;
    }
    buildManifest(worktreeRoot, params) {
        const { agents, skills, commands, mcpServers } = params;
        return {
            version: 1,
            agents,
            skills,
            commands,
            mcpServers,
            checksum: "",
            loadedAt: new Date().toISOString(),
            worktreeRoot,
        };
    }
    walkMdFiles(root) {
        const results = [];
        try {
            const entries = readdirSync(root, { withFileTypes: true });
            for (const entry of entries) {
                const fullPath = join(root, entry.name);
                if (entry.isDirectory()) {
                    results.push(...this.walkMdFiles(fullPath));
                }
                else if (entry.isFile() && entry.name.endsWith(".md")) {
                    results.push(fullPath);
                }
            }
        }
        catch {
        }
        return results;
    }
    walkMdFilesIfExists(root) {
        if (!existsSync(root)) {
            return [];
        }
        return this.walkMdFiles(root);
    }
}
//# sourceMappingURL=opencode-adapter.js.map