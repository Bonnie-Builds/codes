import type { CommandSpec } from "../../dto/index.js";
export interface NormalizeCommandParams {
    filePath: string;
    content: string;
    adapterVersion: string;
}
export declare function normalizeCommandFile(params: NormalizeCommandParams): CommandSpec | null;
//# sourceMappingURL=command-normalizer.d.ts.map