import type { BonnieHarnessManifest } from "../dto/index.js";
export interface ManifestSource {
    readonly sourceFormat: string;
    readonly adapterVersion: string;
    load(worktreeRoot: string): Promise<BonnieHarnessManifest>;
}
//# sourceMappingURL=manifest-source.d.ts.map