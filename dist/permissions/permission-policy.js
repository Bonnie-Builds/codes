export function createDefaultPermissionPolicy(autoAllowClasses = ["read-only"]) {
    const allowedSet = new Set(autoAllowClasses);
    return {
        canAutoAllow(permissionClass) {
            return allowedSet.has(permissionClass);
        },
    };
}
//# sourceMappingURL=permission-policy.js.map