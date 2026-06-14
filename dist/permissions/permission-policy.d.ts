import type { ToolPermissionClass } from "../dto/index.js";
export interface PermissionPolicy {
    canAutoAllow(permissionClass: ToolPermissionClass): boolean;
}
export declare function createDefaultPermissionPolicy(autoAllowClasses?: readonly ToolPermissionClass[]): PermissionPolicy;
//# sourceMappingURL=permission-policy.d.ts.map