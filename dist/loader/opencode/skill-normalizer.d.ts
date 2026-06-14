import type { SkillSpec } from "../../dto/index.js";
export interface NormalizeSkillParams {
    filePath: string;
    content: string;
    adapterVersion: string;
}
export declare function normalizeSkillFile(params: NormalizeSkillParams): SkillSpec | null;
//# sourceMappingURL=skill-normalizer.d.ts.map