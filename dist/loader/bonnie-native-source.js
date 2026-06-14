import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { BUILTIN_MANIFEST } from "./builtin-manifest.js";
const ADAPTER_VERSION = "1.0.0";
const BONNIE_DIR = ".bonnie";
const MANIFEST_SEARCH_PATHS = [
    ".bonnie/project.json",
    ".bonnie/harness.json",
    "bonnie.harness.json",
];
const bonnieNativeProvenanceSchema = z.object({
    sourcePath: z.string().optional(),
    sourceFormat: z.string().optional(),
    normalizedId: z.string().optional(),
    adapterVersion: z.string().optional(),
    version: z.number().optional(),
});
const bonnieNativeAgentSchema = z.object({
    id: z.string().min(1),
    name: z.string().default(""),
    description: z.string().default(""),
    role: z.enum(["primary", "subagent", "specialist"]).default("primary"),
    skillIds: z.array(z.string()).default([]),
    subagentIds: z.array(z.string()).default([]),
    modelOverride: z.string().optional(),
    provenance: bonnieNativeProvenanceSchema.optional(),
});
const bonnieNativeSkillSchema = z.object({
    id: z.string().min(1),
    name: z.string().default(""),
    content: z.string().default(""),
    agentIds: z.array(z.string()).default([]),
    provenance: bonnieNativeProvenanceSchema.optional(),
});
const bonnieNativeCommandSchema = z.object({
    id: z.string().min(1),
    name: z.string().default(""),
    description: z.string().default(""),
    content: z.string().default(""),
    agentIds: z.array(z.string()).default([]),
    provenance: bonnieNativeProvenanceSchema.optional(),
});
const bonnieNativeMcpServerSchema = z.object({
    id: z.string().min(1),
    name: z.string().default(""),
    command: z.string().default(""),
    args: z.array(z.string()).default([]),
    requiredEnv: z.array(z.string()).default([]),
    provenance: bonnieNativeProvenanceSchema.optional(),
});
const bonnieNativeManifestFileSchema = z.object({
    version: z.number().default(1),
    agents: z.array(bonnieNativeAgentSchema).default([]),
    skills: z.array(bonnieNativeSkillSchema).default([]),
    commands: z.array(bonnieNativeCommandSchema).default([]),
    mcpServers: z.array(bonnieNativeMcpServerSchema).default([]),
});
const bonnieProjectConfigSchema = z.object({
    version: z.union([z.number(), z.string()]).optional(),
    agents: z.object({
        allowlist: z.array(z.string()).default([]),
    }).optional(),
}).passthrough();
export class BonnieNativeSource {
    sourceFormat = "bonnie-native";
    adapterVersion = ADAPTER_VERSION;
    async load(worktreeRoot) {
        const filePath = this.resolveManifestPath(worktreeRoot);
        if (filePath === null) {
            console.warn(`[BonnieNativeSource] No Bonnie project config found under ${worktreeRoot}. ` +
                `Searched: ${MANIFEST_SEARCH_PATHS.map((p) => join(worktreeRoot, p)).join(", ")}. ` +
                `Falling back to built-in agents.`);
            return this.buildManifestFromBuiltin(worktreeRoot);
        }
        let rawContent;
        try {
            rawContent = readFileSync(filePath, "utf-8");
        }
        catch (err) {
            console.warn(`[BonnieNativeSource] Cannot read manifest file at ${filePath}: ${String(err)}. ` +
                `Falling back to built-in agents.`);
            return this.buildManifestFromBuiltin(worktreeRoot);
        }
        let rawJson;
        try {
            rawJson = JSON.parse(rawContent);
        }
        catch (err) {
            console.warn(`[BonnieNativeSource] Invalid JSON in manifest file at ${filePath}: ${String(err)}. ` +
                `Falling back to built-in agents.`);
            return this.buildManifestFromBuiltin(worktreeRoot);
        }
        const result = bonnieNativeManifestFileSchema.safeParse(rawJson);
        if (!result.success) {
            const projectConfigResult = bonnieProjectConfigSchema.safeParse(rawJson);
            if (projectConfigResult.success && this.isProjectConfigPath(filePath)) {
                return this.buildManifestFromProjectConfig(worktreeRoot, filePath, projectConfigResult.data);
            }
            console.warn(`[BonnieNativeSource] Schema validation failed for ${filePath}:`, result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
            return this.buildManifestFromBuiltin(worktreeRoot);
        }
        return this.buildManifest(worktreeRoot, filePath, result.data);
    }
    resolveManifestPath(worktreeRoot) {
        for (const relativePath of MANIFEST_SEARCH_PATHS) {
            const candidate = join(worktreeRoot, relativePath);
            if (existsSync(candidate)) {
                return candidate;
            }
        }
        return null;
    }
    isProjectConfigPath(filePath) {
        return filePath.endsWith(join(BONNIE_DIR, "project.json"));
    }
    buildManifest(worktreeRoot, filePath, parsed) {
        const agents = this.normalizeAgents(filePath, parsed.agents);
        const skills = this.normalizeSkills(filePath, parsed.skills);
        const mergedAgents = this.mergeDirectoryAgents(worktreeRoot, agents);
        const mergedSkills = this.mergeDirectorySkills(worktreeRoot, skills);
        return {
            version: 1,
            agents: mergedAgents,
            skills: mergedSkills,
            commands: this.normalizeCommands(filePath, parsed.commands),
            mcpServers: this.normalizeMcpServers(filePath, parsed.mcpServers),
            checksum: "",
            loadedAt: new Date().toISOString(),
            worktreeRoot,
        };
    }
    buildEmptyManifest(worktreeRoot) {
        return {
            version: 1,
            agents: [],
            skills: [],
            commands: [],
            mcpServers: [],
            checksum: "",
            loadedAt: new Date().toISOString(),
            worktreeRoot,
        };
    }
    buildManifestFromBuiltin(worktreeRoot) {
        return {
            version: BUILTIN_MANIFEST.version,
            agents: BUILTIN_MANIFEST.agents,
            skills: BUILTIN_MANIFEST.skills,
            commands: BUILTIN_MANIFEST.commands,
            mcpServers: BUILTIN_MANIFEST.mcpServers,
            checksum: "",
            loadedAt: new Date().toISOString(),
            worktreeRoot,
        };
    }
    buildManifestFromProjectConfig(worktreeRoot, filePath, parsed) {
        const allowedAgentIds = new Set(parsed.agents?.allowlist ?? BUILTIN_MANIFEST.agents.map((agent) => agent.id));
        const builtInAgents = BUILTIN_MANIFEST.agents.filter((agent) => allowedAgentIds.has(agent.id));
        return {
            version: BUILTIN_MANIFEST.version,
            agents: this.mergeDirectoryAgents(worktreeRoot, builtInAgents),
            skills: this.mergeDirectorySkills(worktreeRoot, BUILTIN_MANIFEST.skills),
            commands: BUILTIN_MANIFEST.commands,
            mcpServers: BUILTIN_MANIFEST.mcpServers,
            checksum: "",
            loadedAt: new Date().toISOString(),
            worktreeRoot,
        };
    }
    mergeDirectoryAgents(worktreeRoot, baseline) {
        const dirAgents = this.discoverDirectoryAgents(worktreeRoot, baseline);
        const map = new Map();
        for (const agent of baseline) {
            map.set(agent.id, agent);
        }
        for (const agent of dirAgents) {
            map.set(agent.id, agent);
        }
        return [...map.values()];
    }
    mergeDirectorySkills(worktreeRoot, baseline) {
        const dirSkills = this.discoverDirectorySkills(worktreeRoot);
        const map = new Map();
        for (const skill of baseline) {
            map.set(skill.id, skill);
        }
        for (const skill of dirSkills) {
            map.set(skill.id, skill);
        }
        return [...map.values()];
    }
    discoverDirectoryAgents(worktreeRoot, existing) {
        const agentsDir = join(worktreeRoot, BONNIE_DIR, "agents");
        const files = this.scanJsonFiles(agentsDir);
        if (files.length === 0) {
            return [];
        }
        const profiles = [];
        const existingIds = new Set(existing.map((a) => a.id));
        for (const filePath of files) {
            try {
                const rawContent = readFileSync(filePath, "utf-8");
                const rawJson = JSON.parse(rawContent);
                if (typeof rawJson.id !== "string" || !rawJson.id) {
                    console.warn(`[BonnieNativeSource] Skipping agent file ${filePath}: missing or invalid "id"`);
                    continue;
                }
                const agentId = rawJson.id;
                const profile = {
                    id: agentId,
                    name: typeof rawJson.name === "string" && rawJson.name.length > 0
                        ? rawJson.name
                        : agentId,
                    description: typeof rawJson.description === "string" ? rawJson.description : "",
                    role: this.parseRole(rawJson.role),
                    skillIds: Array.isArray(rawJson.skillIds)
                        ? rawJson.skillIds
                        : [],
                    subagentIds: Array.isArray(rawJson.subagentIds)
                        ? rawJson.subagentIds
                        : [],
                    modelOverride: typeof rawJson.modelOverride === "string"
                        ? rawJson.modelOverride
                        : undefined,
                    provenance: {
                        sourcePath: filePath,
                        sourceFormat: this.sourceFormat,
                        normalizedId: agentId,
                        adapterVersion: this.adapterVersion,
                        version: 1,
                    },
                };
                profiles.push(profile);
            }
            catch (err) {
                console.warn(`[BonnieNativeSource] Cannot read agent file ${filePath}: ${String(err)}`);
            }
        }
        return profiles;
    }
    discoverDirectorySkills(worktreeRoot) {
        const skillsDir = join(worktreeRoot, BONNIE_DIR, "skills");
        const files = this.scanJsonFiles(skillsDir);
        if (files.length === 0) {
            return [];
        }
        const specs = [];
        for (const filePath of files) {
            try {
                const rawContent = readFileSync(filePath, "utf-8");
                const rawJson = JSON.parse(rawContent);
                if (typeof rawJson.id !== "string" || !rawJson.id) {
                    console.warn(`[BonnieNativeSource] Skipping skill file ${filePath}: missing or invalid "id"`);
                    continue;
                }
                const skillId = rawJson.id;
                const spec = {
                    id: skillId,
                    name: typeof rawJson.name === "string" && rawJson.name.length > 0
                        ? rawJson.name
                        : skillId,
                    content: typeof rawJson.content === "string" ? rawJson.content : "",
                    agentIds: Array.isArray(rawJson.agentIds)
                        ? rawJson.agentIds
                        : [],
                    provenance: {
                        sourcePath: filePath,
                        sourceFormat: this.sourceFormat,
                        normalizedId: skillId,
                        adapterVersion: this.adapterVersion,
                        version: 1,
                    },
                };
                specs.push(spec);
            }
            catch (err) {
                console.warn(`[BonnieNativeSource] Cannot read skill file ${filePath}: ${String(err)}`);
            }
        }
        return specs;
    }
    scanJsonFiles(dirPath) {
        if (!existsSync(dirPath)) {
            return [];
        }
        try {
            const entries = readdirSync(dirPath, { withFileTypes: true });
            return entries
                .filter((e) => e.isFile() && e.name.endsWith(".json"))
                .map((e) => join(dirPath, e.name));
        }
        catch (err) {
            console.warn(`[BonnieNativeSource] Cannot scan directory ${dirPath}: ${String(err)}`);
            return [];
        }
    }
    parseRole(role) {
        if (role === "primary" || role === "subagent" || role === "specialist") {
            return role;
        }
        return "primary";
    }
    normalizeAgents(filePath, agents) {
        const profiles = [];
        const seenIds = new Set();
        for (const a of agents) {
            if (seenIds.has(a.id)) {
                console.warn(`[BonnieNativeSource] Skipping duplicate agent ID: "${a.id}"`);
                continue;
            }
            seenIds.add(a.id);
            profiles.push({
                id: a.id,
                name: a.name || a.id,
                description: a.description,
                role: a.role,
                skillIds: a.skillIds,
                subagentIds: a.subagentIds,
                modelOverride: a.modelOverride,
                provenance: {
                    sourcePath: filePath,
                    sourceFormat: this.sourceFormat,
                    normalizedId: a.id,
                    adapterVersion: this.adapterVersion,
                    version: 1,
                },
            });
        }
        return profiles;
    }
    normalizeSkills(filePath, skills) {
        const specs = [];
        const seenIds = new Set();
        for (const s of skills) {
            if (seenIds.has(s.id)) {
                console.warn(`[BonnieNativeSource] Skipping duplicate skill ID: "${s.id}"`);
                continue;
            }
            seenIds.add(s.id);
            specs.push({
                id: s.id,
                name: s.name || s.id,
                content: s.content,
                agentIds: s.agentIds,
                provenance: {
                    sourcePath: filePath,
                    sourceFormat: this.sourceFormat,
                    normalizedId: s.id,
                    adapterVersion: this.adapterVersion,
                    version: 1,
                },
            });
        }
        return specs;
    }
    normalizeCommands(filePath, commands) {
        const specs = [];
        const seenIds = new Set();
        for (const c of commands) {
            if (seenIds.has(c.id)) {
                console.warn(`[BonnieNativeSource] Skipping duplicate command ID: "${c.id}"`);
                continue;
            }
            seenIds.add(c.id);
            specs.push({
                id: c.id,
                name: c.name || c.id,
                description: c.description,
                content: c.content,
                agentIds: c.agentIds,
                provenance: {
                    sourcePath: filePath,
                    sourceFormat: this.sourceFormat,
                    normalizedId: c.id,
                    adapterVersion: this.adapterVersion,
                    version: 1,
                },
            });
        }
        return specs;
    }
    normalizeMcpServers(filePath, mcpServers) {
        const specs = [];
        const seenIds = new Set();
        for (const m of mcpServers) {
            if (seenIds.has(m.id)) {
                console.warn(`[BonnieNativeSource] Skipping duplicate MCP server ID: "${m.id}"`);
                continue;
            }
            seenIds.add(m.id);
            specs.push({
                id: m.id,
                name: m.name || m.id,
                command: m.command,
                args: m.args,
                requiredEnv: m.requiredEnv,
                provenance: {
                    sourcePath: filePath,
                    sourceFormat: this.sourceFormat,
                    normalizedId: m.id,
                    adapterVersion: this.adapterVersion,
                    version: 1,
                },
            });
        }
        return specs;
    }
}
//# sourceMappingURL=bonnie-native-source.js.map