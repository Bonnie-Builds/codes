export const NON_PERSISTED_MARKER = "__harness_internal_non_persisted__";
export const SESSION_SCOPED_MARKER = "__harness_internal_session_scoped__";
export function markAsNonPersisted(obj) {
    const marked = obj;
    marked[NON_PERSISTED_MARKER] = true;
    return marked;
}
export function markAsSessionScoped(obj) {
    const marked = obj;
    marked[SESSION_SCOPED_MARKER] = true;
    return marked;
}
export function isNonPersisted(obj) {
    return obj[NON_PERSISTED_MARKER] === true;
}
export function isSessionScoped(obj) {
    return obj[SESSION_SCOPED_MARKER] === true;
}
export function stripContextMarkers(obj) {
    const cleaned = {};
    for (const key of Object.keys(obj)) {
        if (key === NON_PERSISTED_MARKER || key === SESSION_SCOPED_MARKER) {
            continue;
        }
        cleaned[key] = obj[key];
    }
    return cleaned;
}
export function assertNotPersisted(obj) {
    if (isNonPersisted(obj)) {
        throw new Error("SAFETY VIOLATION: Attempted to output non-persisted internal context " +
            "to a user-visible channel. This is a harness bug. " +
            "Internal context must be stripped before serialization.");
    }
}
export function assertNotSessionScoped(obj) {
    if (isSessionScoped(obj)) {
        throw new Error("SAFETY VIOLATION: Attempted to output session-scoped internal context " +
            "to a user-visible channel. This is a harness bug. " +
            "Session-scoped context must be discarded at session teardown.");
    }
}
//# sourceMappingURL=context-markers.js.map