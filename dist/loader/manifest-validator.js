import { bonnieHarnessManifestSchema } from "../dto/index.js";
export function validateManifest(manifest) {
    const errors = [];
    const schemaResult = bonnieHarnessManifestSchema.safeParse(manifest);
    if (!schemaResult.success) {
        for (const issue of schemaResult.error.issues) {
            errors.push({
                message: `Schema validation failed: ${issue.path.join(".")} — ${issue.message}`,
            });
        }
    }
    errors.push(...detectDuplicateIds(manifest));
    errors.push(...validateSubagentContracts(manifest));
    return {
        valid: errors.length === 0,
        errors,
    };
}
const SAFE_ID_PATTERN = /^[a-z][a-z0-9-]{0,63}$/;
function validateSubagentContracts(manifest) {
    const errors = [];
    const agentIds = new Set(manifest.agents.map((agent) => agent.id));
    const subagentCapableIds = new Set(manifest.agents
        .filter((agent) => agent.role === "subagent" || agent.role === "specialist")
        .map((agent) => agent.id));
    for (const agent of manifest.agents) {
        if (!SAFE_ID_PATTERN.test(agent.id)) {
            errors.push({
                message: `Invalid agent ID for runtime launch: "${agent.id}"`,
                entityType: "agent",
                entityId: agent.id,
            });
        }
        const seenTargets = new Set();
        for (const targetId of agent.subagentIds) {
            if (!SAFE_ID_PATTERN.test(targetId)) {
                errors.push({
                    message: `Invalid subagent target ID: "${targetId}"`,
                    entityType: "agent",
                    entityId: agent.id,
                });
            }
            if (seenTargets.has(targetId)) {
                errors.push({
                    message: `Duplicate subagent target "${targetId}" on agent "${agent.id}"`,
                    entityType: "agent",
                    entityId: agent.id,
                });
            }
            seenTargets.add(targetId);
            if (!agentIds.has(targetId)) {
                errors.push({
                    message: `Agent "${agent.id}" declares unknown subagent target "${targetId}"`,
                    entityType: "agent",
                    entityId: agent.id,
                });
                continue;
            }
            if (!subagentCapableIds.has(targetId)) {
                errors.push({
                    message: `Agent "${agent.id}" delegates to non-subagent target "${targetId}"`,
                    entityType: "agent",
                    entityId: agent.id,
                });
            }
        }
    }
    return errors;
}
function detectDuplicateIds(manifest) {
    const errors = [];
    errors.push(...checkDuplicates(manifest.agents.map((a) => a.id), "agent"));
    errors.push(...checkDuplicates(manifest.skills.map((s) => s.id), "skill"));
    errors.push(...checkDuplicates(manifest.commands.map((c) => c.id), "command"));
    errors.push(...checkDuplicates(manifest.mcpServers.map((m) => m.id), "mcpServer"));
    return errors;
}
function checkDuplicates(ids, entityType) {
    const errors = [];
    const seen = new Set();
    for (const id of ids) {
        if (seen.has(id)) {
            errors.push({
                message: `Duplicate ${entityType} ID: "${id}"`,
                entityType,
                entityId: id,
            });
        }
        seen.add(id);
    }
    return errors;
}
//# sourceMappingURL=manifest-validator.js.map