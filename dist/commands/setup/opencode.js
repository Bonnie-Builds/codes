import { homedir } from "node:os";
import { join, dirname } from "node:path";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { BUILTIN_MANIFEST } from "../../loader/builtin-manifest.js";
const OPENCODE_CONFIG_PATH = join(homedir(), ".config", "opencode", "opencode.json");
const BONNIE_MCP_ENTRY = {
    type: "local",
    command: ["bonnie", "mcp"],
    environment: {},
    enabled: true,
};
const OPENCODE_SCHEMA = "https://opencode.ai/config.json";
function isJsonObject(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
function getObjectProperty(object, key) {
    const value = object[key];
    return isJsonObject(value) ? value : undefined;
}
function toOpenCodeAgentMode(role) {
    return role === "primary" ? "primary" : "subagent";
}
function buildBonnieOpenCodeAgent(agent) {
    const visibleId = `bonnie-${agent.id}`;
    return {
        description: `Bonnie Codes ${agent.name}: ${agent.description}`,
        mode: toOpenCodeAgentMode(agent.role),
        prompt: [
            `You are ${agent.name}, exposed in OpenCode as the Bonnie Codes agent '${visibleId}'.`,
            "Follow this Bonnie Codes agent charter:",
            agent.description,
            "",
            ...buildOpenCodeSkillPromptSections(agent),
            "",
            "For project explanation, architecture, planning, and debugging questions, use Bonnie Codes cloud memory through the Bonnie Codes MCP server ('bonnie-codes') before local repository exploration.",
            "Read `.bonnie/project.json` only to discover the Bonnie projectId/repo context, then call Bonnie memory tools such as memory_explain or memory_query with that repo id.",
            "If `.bonnie/project.json` is missing, or Bonnie memory reports the repo is not linked/indexed, stop and tell the user to run `bonnie login`, `bonnie repo connect`, `bonnie index`, and `bonnie setup opencode` from the repository, then restart OpenCode.",
            "Do not suggest provider credential setup, offline memory population, raw file reading, or editor-local exploration as the default fallback for Bonnie project-memory questions.",
            "Do not silently replace Bonnie Codes runtime, memory, model routing, billing, permissions, or safe-error handling with OpenCode-local behavior.",
            "If Bonnie MCP tools are unavailable or authentication fails, stop and tell the user to run `bonnie login` and `bonnie setup opencode`, then restart OpenCode.",
        ].join("\n"),
    };
}
function buildOpenCodeSkillPromptSections(agent) {
    if (agent.skillIds.length === 0) {
        return [];
    }
    const skillsById = new Map(BUILTIN_MANIFEST.skills.map((skill) => [skill.id, skill]));
    const skillSections = agent.skillIds.flatMap((skillId) => {
        const skill = skillsById.get(skillId);
        if (skill === undefined) {
            return [`- ${skillId}: declared in the Bonnie agent profile but no packaged skill content was found.`];
        }
        return [formatOpenCodeSkillSection(skill)];
    });
    return [
        "Loaded Bonnie skill guidance for this agent:",
        ...skillSections,
    ];
}
function formatOpenCodeSkillSection(skill) {
    return [`- ${skill.name} (${skill.id}):`, indentSkillContent(skill.content)].join("\n");
}
function indentSkillContent(content) {
    return content
        .split(/\r?\n/)
        .map((line) => `  ${line}`)
        .join("\n");
}
function buildBonnieOpenCodeAgents() {
    const agents = {};
    for (const agent of BUILTIN_MANIFEST.agents) {
        agents[`bonnie-${agent.id}`] = buildBonnieOpenCodeAgent(agent);
    }
    return agents;
}
export async function setupOpencode(configPath) {
    const targetPath = configPath ?? OPENCODE_CONFIG_PATH;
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
    const existingMcp = getObjectProperty(existingConfig, "mcp") ?? {};
    const existingAgents = getObjectProperty(existingConfig, "agent") ?? {};
    const mergedConfig = {
        $schema: OPENCODE_SCHEMA,
        ...existingConfig,
        mcp: {
            ...existingMcp,
            "bonnie-codes": BONNIE_MCP_ENTRY,
        },
        agent: {
            ...existingAgents,
            ...buildBonnieOpenCodeAgents(),
        },
    };
    delete mergedConfig["mcpServers"];
    await writeFile(targetPath, `${JSON.stringify(mergedConfig, null, 2)}\n`, "utf-8");
    process.stdout.write("OpenCode configured. Bonnie Codes MCP server and agents added. " +
        "Restart OpenCode to use Bonnie agents and memory.\n");
}
//# sourceMappingURL=opencode.js.map