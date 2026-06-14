import type { BonnieHarnessManifest } from "../dto/index.js";
import type { ManifestSource } from "./manifest-source.js";
export declare class BonnieNativeSource implements ManifestSource {
    readonly sourceFormat = "bonnie-native";
    readonly adapterVersion = "1.0.0";
    load(worktreeRoot: string): Promise<BonnieHarnessManifest>;
    private resolveManifestPath;
    private isProjectConfigPath;
    private buildManifest;
    private buildEmptyManifest;
    private buildManifestFromBuiltin;
    private buildManifestFromProjectConfig;
    private mergeDirectoryAgents;
    private mergeDirectorySkills;
    private discoverDirectoryAgents;
    private discoverDirectorySkills;
    private scanJsonFiles;
    private parseRole;
    private normalizeAgents;
    private normalizeSkills;
    private normalizeCommands;
    private normalizeMcpServers;
}
//# sourceMappingURL=bonnie-native-source.d.ts.map