import type { AgentProfile } from "../../dto/index.js";
export interface NormalizeAgentParams {
    filePath: string;
    content: string;
    adapterVersion: string;
}
export declare function normalizeAgentFile(params: NormalizeAgentParams): AgentProfile | null;
//# sourceMappingURL=agent-normalizer.d.ts.map