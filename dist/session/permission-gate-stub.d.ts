import type { PermissionRequest, PermissionDecision } from "../dto/index.js";
export interface PermissionGate {
    checkPermission(request: PermissionRequest, signal: AbortSignal): Promise<PermissionDecision>;
}
export declare function createPermissionGateStub(): PermissionGate;
//# sourceMappingURL=permission-gate-stub.d.ts.map