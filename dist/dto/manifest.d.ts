import { z } from "zod";
export interface ManifestProvenance {
    sourcePath: string;
    sourceFormat: string;
    normalizedId: string;
    adapterVersion: string;
    version: number;
}
export declare const manifestProvenanceSchema: z.ZodObject<{
    sourcePath: z.ZodString;
    sourceFormat: z.ZodString;
    normalizedId: z.ZodString;
    adapterVersion: z.ZodString;
    version: z.ZodNumber;
}, z.core.$strip>;
export interface AgentProfile {
    id: string;
    name: string;
    description: string;
    role: "primary" | "subagent" | "specialist";
    skillIds: string[];
    subagentIds: string[];
    modelOverride?: string;
    provenance: ManifestProvenance;
}
export declare const agentProfileSchema: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    description: z.ZodString;
    role: z.ZodEnum<{
        primary: "primary";
        subagent: "subagent";
        specialist: "specialist";
    }>;
    skillIds: z.ZodArray<z.ZodString>;
    subagentIds: z.ZodArray<z.ZodString>;
    modelOverride: z.ZodOptional<z.ZodString>;
    provenance: z.ZodObject<{
        sourcePath: z.ZodString;
        sourceFormat: z.ZodString;
        normalizedId: z.ZodString;
        adapterVersion: z.ZodString;
        version: z.ZodNumber;
    }, z.core.$strip>;
}, z.core.$strip>;
export interface SkillSpec {
    id: string;
    name: string;
    content: string;
    agentIds: string[];
    provenance: ManifestProvenance;
}
export declare const skillSpecSchema: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    content: z.ZodString;
    agentIds: z.ZodArray<z.ZodString>;
    provenance: z.ZodObject<{
        sourcePath: z.ZodString;
        sourceFormat: z.ZodString;
        normalizedId: z.ZodString;
        adapterVersion: z.ZodString;
        version: z.ZodNumber;
    }, z.core.$strip>;
}, z.core.$strip>;
export interface CommandSpec {
    id: string;
    name: string;
    description: string;
    content: string;
    agentIds: string[];
    provenance: ManifestProvenance;
}
export declare const commandSpecSchema: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    description: z.ZodString;
    content: z.ZodString;
    agentIds: z.ZodArray<z.ZodString>;
    provenance: z.ZodObject<{
        sourcePath: z.ZodString;
        sourceFormat: z.ZodString;
        normalizedId: z.ZodString;
        adapterVersion: z.ZodString;
        version: z.ZodNumber;
    }, z.core.$strip>;
}, z.core.$strip>;
export interface McpServerSpec {
    id: string;
    name: string;
    command: string;
    args: string[];
    requiredEnv: string[];
    provenance: ManifestProvenance;
}
export declare const mcpServerSpecSchema: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    command: z.ZodString;
    args: z.ZodArray<z.ZodString>;
    requiredEnv: z.ZodArray<z.ZodString>;
    provenance: z.ZodObject<{
        sourcePath: z.ZodString;
        sourceFormat: z.ZodString;
        normalizedId: z.ZodString;
        adapterVersion: z.ZodString;
        version: z.ZodNumber;
    }, z.core.$strip>;
}, z.core.$strip>;
export interface BonnieHarnessManifest {
    version: number;
    agents: AgentProfile[];
    skills: SkillSpec[];
    commands: CommandSpec[];
    mcpServers: McpServerSpec[];
    checksum: string;
    loadedAt: string;
    worktreeRoot: string;
}
export declare const bonnieHarnessManifestSchema: z.ZodObject<{
    version: z.ZodNumber;
    agents: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        description: z.ZodString;
        role: z.ZodEnum<{
            primary: "primary";
            subagent: "subagent";
            specialist: "specialist";
        }>;
        skillIds: z.ZodArray<z.ZodString>;
        subagentIds: z.ZodArray<z.ZodString>;
        modelOverride: z.ZodOptional<z.ZodString>;
        provenance: z.ZodObject<{
            sourcePath: z.ZodString;
            sourceFormat: z.ZodString;
            normalizedId: z.ZodString;
            adapterVersion: z.ZodString;
            version: z.ZodNumber;
        }, z.core.$strip>;
    }, z.core.$strip>>;
    skills: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        content: z.ZodString;
        agentIds: z.ZodArray<z.ZodString>;
        provenance: z.ZodObject<{
            sourcePath: z.ZodString;
            sourceFormat: z.ZodString;
            normalizedId: z.ZodString;
            adapterVersion: z.ZodString;
            version: z.ZodNumber;
        }, z.core.$strip>;
    }, z.core.$strip>>;
    commands: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        description: z.ZodString;
        content: z.ZodString;
        agentIds: z.ZodArray<z.ZodString>;
        provenance: z.ZodObject<{
            sourcePath: z.ZodString;
            sourceFormat: z.ZodString;
            normalizedId: z.ZodString;
            adapterVersion: z.ZodString;
            version: z.ZodNumber;
        }, z.core.$strip>;
    }, z.core.$strip>>;
    mcpServers: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        command: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        requiredEnv: z.ZodArray<z.ZodString>;
        provenance: z.ZodObject<{
            sourcePath: z.ZodString;
            sourceFormat: z.ZodString;
            normalizedId: z.ZodString;
            adapterVersion: z.ZodString;
            version: z.ZodNumber;
        }, z.core.$strip>;
    }, z.core.$strip>>;
    checksum: z.ZodString;
    loadedAt: z.ZodString;
    worktreeRoot: z.ZodString;
}, z.core.$strip>;
//# sourceMappingURL=manifest.d.ts.map