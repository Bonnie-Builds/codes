import { readRepoRules } from "../loader/opencode/repo-rules-reader.js";
import { markAsNonPersisted, markAsSessionScoped, } from "../safe-error/context-markers.js";
export function assembleInternalContext(manifest, worktreeRoot, agentId, modelId) {
    const repoRules = readRepoRules(worktreeRoot);
    const resolvedAgentId = agentId ?? manifest.agents[0]?.id ?? "default-agent";
    const agentProfile = selectAgentProfile(manifest, resolvedAgentId);
    const modelRouteContext = buildModelRouteContext(manifest, agentProfile, modelId);
    const toolPolicyContext = buildToolPolicyContext(manifest, agentProfile);
    const context = {
        repoRules,
        agentProfile,
        modelRouteContext,
        toolPolicyContext,
        worktreeRoot,
    };
    const marked = markAsNonPersisted(markAsSessionScoped(context));
    return marked;
}
function selectAgentProfile(manifest, agentId) {
    const found = manifest.agents.find((a) => a.id === agentId);
    if (found) {
        return found;
    }
    return {
        id: agentId,
        name: agentId,
        description: "Agent not found in manifest — using fallback profile",
        role: "primary",
        skillIds: [],
        subagentIds: [],
        provenance: {
            sourcePath: "unknown",
            sourceFormat: "fallback",
            normalizedId: agentId,
            adapterVersion: "0.0.0",
            version: 1,
        },
    };
}
function buildModelRouteContext(manifest, agentProfile, modelId) {
    const context = {
        selectedModelId: modelId ?? "default",
        agentModelOverride: agentProfile.modelOverride ?? "none",
        manifestAgentCount: String(manifest.agents.length),
        manifestMCPCount: String(manifest.mcpServers.length),
    };
    return context;
}
function buildToolPolicyContext(manifest, agentProfile) {
    const context = {
        availableSkillCount: String(manifest.skills.length),
        availableCommandCount: String(manifest.commands.length),
        availableMCPServerCount: String(manifest.mcpServers.length),
        availableMemoryToolCount: "4",
        agentSkillCount: String(agentProfile.skillIds.length),
        agentSubagentCount: String(agentProfile.subagentIds.length),
    };
    return context;
}
//# sourceMappingURL=context-assembly.js.map