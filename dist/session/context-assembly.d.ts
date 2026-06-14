import type { BonnieHarnessManifest, AgentProfile } from "../dto/index.js";
import type { RepoRuleFile } from "../loader/opencode/repo-rules-reader.js";
export interface HarnessInternalContext {
    repoRules: RepoRuleFile[];
    agentProfile: AgentProfile;
    modelRouteContext: Record<string, string>;
    toolPolicyContext: Record<string, string>;
    worktreeRoot: string;
}
export declare function assembleInternalContext(manifest: BonnieHarnessManifest, worktreeRoot: string, agentId?: string, modelId?: string): HarnessInternalContext;
//# sourceMappingURL=context-assembly.d.ts.map