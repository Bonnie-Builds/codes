import type { BonnieHarnessManifest } from "../../dto/index.js";
import type { ManifestSource } from "../manifest-source.js";
export declare class OpenCodeAdapter implements ManifestSource {
    readonly sourceFormat = "opencode";
    readonly adapterVersion = "1.0.0";
    load(worktreeRoot: string): Promise<BonnieHarnessManifest>;
    private resolveOpenCodeDir;
    private loadAgents;
    private loadSkills;
    private loadCommands;
    private bundleDocsIntoManifest;
    private crossLink;
    private buildManifest;
    private walkMdFiles;
    private walkMdFilesIfExists;
}
//# sourceMappingURL=opencode-adapter.d.ts.map