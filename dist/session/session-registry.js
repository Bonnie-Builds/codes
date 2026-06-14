const registry = new Map();
export function registerSession(worktreeRoot, session) {
    const normalized = normalizePath(worktreeRoot);
    if (registry.has(normalized)) {
        throw new Error(`A session is already active for worktree root: ${normalized}. ` +
            "Invariant 1: only one session per worktree root is allowed.");
    }
    registry.set(normalized, session);
}
export function deregisterSession(worktreeRoot) {
    const normalized = normalizePath(worktreeRoot);
    registry.delete(normalized);
}
export function getSessionByRoot(worktreeRoot) {
    const normalized = normalizePath(worktreeRoot);
    return registry.get(normalized);
}
export function hasSessionForRoot(worktreeRoot) {
    const normalized = normalizePath(worktreeRoot);
    return registry.has(normalized);
}
export function getActiveSessionCount() {
    return registry.size;
}
export function clearRegistry() {
    registry.clear();
}
function normalizePath(path) {
    let normalized = path.replace(/\/+$/, "");
    normalized = normalized.replace(/\/{2,}/g, "/");
    return normalized;
}
//# sourceMappingURL=session-registry.js.map