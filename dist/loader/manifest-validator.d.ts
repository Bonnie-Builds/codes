import type { BonnieHarnessManifest } from "../dto/index.js";
export interface ManifestValidationError {
    message: string;
    entityType?: "agent" | "skill" | "command" | "mcpServer";
    entityId?: string;
}
export interface ManifestValidationResult {
    valid: boolean;
    errors: ManifestValidationError[];
}
export declare function validateManifest(manifest: BonnieHarnessManifest): ManifestValidationResult;
//# sourceMappingURL=manifest-validator.d.ts.map