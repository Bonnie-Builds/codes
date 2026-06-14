export { mapExceptionToSafeErrorCode, buildSafeHarnessError, buildSafeErrorSummary } from "./error-mapping.js";
export { SENSITIVE_KEY_PATTERNS, SENSITIVE_VALUE_PATTERNS, INTERNAL_CONTEXT_KEY_PATTERNS, isSensitiveKey, isInternalContextKey, isSensitiveValue, redactString, redactObject, redactAndSerialize, } from "./redaction.js";
export { NON_PERSISTED_MARKER, SESSION_SCOPED_MARKER, markAsNonPersisted, markAsSessionScoped, isNonPersisted, isSessionScoped, stripContextMarkers, assertNotPersisted, assertNotSessionScoped, } from "./context-markers.js";
export type { NonPersisted, SessionScoped } from "./context-markers.js";
export { notLoggedInMessage, authFailedMessage, memoryUnavailableMessage, modelUnavailableMessage, gitHubAccessFailedMessage, genericErrorMessage, } from "./cli-error-messages.js";
//# sourceMappingURL=index.d.ts.map