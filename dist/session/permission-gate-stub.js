export function createPermissionGateStub() {
    return {
        async checkPermission(request, _signal) {
            const allowed = request.permissionClass === "read-only";
            return {
                sessionId: request.sessionId,
                turnId: request.turnId,
                requestId: `stub-${request.toolId}`,
                outcome: allowed ? "allowed" : "denied",
                reason: allowed
                    ? undefined
                    : `[stub] Permission class '${request.permissionClass}' requires explicit permission`,
                decidedBy: "harness-stub",
                decidedAt: new Date().toISOString(),
            };
        },
    };
}
//# sourceMappingURL=permission-gate-stub.js.map