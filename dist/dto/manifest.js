import { z } from "zod";
export const manifestProvenanceSchema = z.object({
    sourcePath: z.string(),
    sourceFormat: z.string(),
    normalizedId: z.string(),
    adapterVersion: z.string(),
    version: z.number(),
});
export const agentProfileSchema = z.object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
    role: z.enum(["primary", "subagent", "specialist"]),
    skillIds: z.array(z.string()),
    subagentIds: z.array(z.string()),
    modelOverride: z.string().optional(),
    provenance: manifestProvenanceSchema,
});
export const skillSpecSchema = z.object({
    id: z.string(),
    name: z.string(),
    content: z.string(),
    agentIds: z.array(z.string()),
    provenance: manifestProvenanceSchema,
});
export const commandSpecSchema = z.object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
    content: z.string(),
    agentIds: z.array(z.string()),
    provenance: manifestProvenanceSchema,
});
export const mcpServerSpecSchema = z.object({
    id: z.string(),
    name: z.string(),
    command: z.string(),
    args: z.array(z.string()),
    requiredEnv: z.array(z.string()),
    provenance: manifestProvenanceSchema,
});
export const bonnieHarnessManifestSchema = z.object({
    version: z.number(),
    agents: z.array(agentProfileSchema),
    skills: z.array(skillSpecSchema),
    commands: z.array(commandSpecSchema),
    mcpServers: z.array(mcpServerSpecSchema),
    checksum: z.string(),
    loadedAt: z.string(),
    worktreeRoot: z.string(),
});
//# sourceMappingURL=manifest.js.map