const PERMISSION_DENIED_PATTERNS = [
    "permission denied",
    "not authorized",
    "unauthorized",
    "forbidden",
    "access denied",
    "insufficient permissions",
    "not allowed",
    "requires permission",
    "requires workspace-write",
    "requires command-exec",
];
const CONFIGURATION_MISSING_PATTERNS = [
    "configuration missing",
    "file not found",
    "enoent",
    "not found",
    "cannot find",
    "no such file",
    "manifest not found",
    "missing required",
    "environment variable",
    "not configured",
    "invalid manifest",
    "invalid configuration",
    "missing env",
];
const MODEL_UNAVAILABLE_PATTERNS = [
    "model unavailable",
    "provider unavailable",
    "model not found",
    "provider not found",
    "rate limit",
    "quota exceeded",
    "service unavailable",
    "upstream error",
    "connection refused",
    "connection reset",
    "timeout",
    "timed out",
    "network error",
    "dns error",
];
const CANCELLED_PATTERNS = [
    "cancelled",
    "canceled",
    "aborted",
    "abort error",
    "user interrupted",
    "interrupted",
    "operation aborted",
];
const PROTOCOL_ERROR_PATTERNS = [
    "protocol error",
    "invalid message",
    "malformed",
    "schema violation",
    "validation failed",
    "unexpected message",
    "bad request",
    "invalid state",
    "invalid transition",
    "parse error",
    "deserialize",
];
const AUTH_FAILED_PATTERNS = [
    "auth_failed",
    "auth failed",
    "authentication failed",
    "login failed",
    "invalid token",
    "token expired",
    "token invalid",
    "not authenticated",
];
const BOOTSTRAP_FAILED_PATTERNS = [
    "bootstrap_failed",
    "bootstrap failed",
    "could not initialize",
    "initialization failed",
];
const REPO_NOT_TRUSTED_PATTERNS = [
    "repo_not_trusted",
    "not trusted",
    "untrusted repo",
    "repository not trusted",
];
const INFERENCE_ERROR_PATTERNS = [
    "inference_contract_error",
    "inference error",
    "unexpected response",
    "model configuration error",
    "invalid model",
    "model overloaded",
    "overloaded",
    "too many requests",
    "content filtered",
    "content filter",
];
export function mapExceptionToSafeErrorCode(error) {
    if (isSafeHarnessError(error)) {
        return error.code;
    }
    const codeFromProperty = tryExtractCode(error);
    if (codeFromProperty !== null) {
        return codeFromProperty;
    }
    const message = extractErrorMessage(error).toLowerCase();
    if (matchesAnyPattern(message, CANCELLED_PATTERNS)) {
        return "cancelled";
    }
    if (matchesAnyPattern(message, AUTH_FAILED_PATTERNS)) {
        return "auth_failed";
    }
    if (matchesAnyPattern(message, REPO_NOT_TRUSTED_PATTERNS)) {
        return "repo_not_trusted";
    }
    if (matchesAnyPattern(message, PERMISSION_DENIED_PATTERNS)) {
        return "permission_denied";
    }
    if (matchesAnyPattern(message, BOOTSTRAP_FAILED_PATTERNS)) {
        return "bootstrap_failed";
    }
    if (matchesAnyPattern(message, INFERENCE_ERROR_PATTERNS)) {
        if (message.includes("overloaded") || message.includes("too many requests") || message.includes("backoff")) {
            return "model_overloaded";
        }
        if (message.includes("content filter")) {
            return "model_content_filtered";
        }
        if (message.includes("invalid model") || message.includes("configuration")) {
            return "model_configuration_error";
        }
        return "inference_contract_error";
    }
    if (matchesAnyPattern(message, MODEL_UNAVAILABLE_PATTERNS)) {
        return "model_unavailable";
    }
    if (matchesAnyPattern(message, PROTOCOL_ERROR_PATTERNS)) {
        return "protocol_error";
    }
    if (matchesAnyPattern(message, CONFIGURATION_MISSING_PATTERNS)) {
        return "configuration_missing";
    }
    return "tool_failed";
}
export function buildSafeErrorSummary(code, message, source) {
    const summary = { message, code };
    if (source !== undefined) {
        summary.source = source;
    }
    return summary;
}
export function buildSafeHarnessError(error, source, version = 1) {
    const code = mapExceptionToSafeErrorCode(error);
    const rawMessage = extractErrorMessage(error);
    const userMessage = sanitizeUserMessage(rawMessage, code);
    const details = sanitizeDetails(rawMessage);
    return {
        code,
        summary: buildSafeErrorSummary(code, userMessage, source),
        details,
        timestamp: new Date().toISOString(),
        version,
    };
}
function isSafeHarnessError(value) {
    if (typeof value !== "object" || value === null) {
        return false;
    }
    const record = value;
    const code = record["code"];
    if (typeof code !== "string") {
        return false;
    }
    return isValidSafeErrorCode(code);
}
function isValidSafeErrorCode(value) {
    return [
        "configuration_missing",
        "permission_denied",
        "tool_failed",
        "model_unavailable",
        "cancelled",
        "protocol_error",
        "login_timeout",
        "browser_unavailable",
        "auth_failed",
        "config_write_failed",
        "repo_not_trusted",
        "bootstrap_failed",
        "browser_tool_unavailable",
        "inference_contract_error",
        "model_configuration_error",
        "model_overloaded",
        "model_content_filtered",
    ].includes(value);
}
function tryExtractCode(error) {
    if (typeof error !== "object" || error === null) {
        return null;
    }
    const record = error;
    const code = record["code"] ?? record["errorCode"] ?? record["safeErrorCode"];
    if (typeof code === "string" && isValidSafeErrorCode(code)) {
        return code;
    }
    return null;
}
function extractErrorMessage(error) {
    if (typeof error === "string") {
        return error;
    }
    if (error instanceof Error) {
        return error.message;
    }
    if (typeof error === "object" && error !== null) {
        const record = error;
        const message = record["message"] ?? record["error"] ?? record["reason"];
        if (typeof message === "string") {
            return message;
        }
    }
    return "An unexpected error occurred";
}
function matchesAnyPattern(message, patterns) {
    return patterns.some((pattern) => message.includes(pattern.toLowerCase()));
}
function sanitizeUserMessage(rawMessage, code) {
    const messages = {
        configuration_missing: "A required configuration is missing or invalid",
        permission_denied: "Permission was denied for the requested operation",
        tool_failed: "The requested operation failed",
        model_unavailable: "The selected model or provider is currently unavailable",
        cancelled: "The operation was cancelled",
        protocol_error: "An unexpected protocol error occurred",
        login_timeout: "Login timed out. Please run bonnie login again.",
        browser_unavailable: "Could not open browser. Complete login manually.",
        auth_failed: "Authentication failed. Please try bonnie login again.",
        config_write_failed: "Could not save configuration. Check permissions on ~/.bonnie/.",
        repo_not_trusted: "This repository is not trusted. Run bonnie to approve access.",
        bootstrap_failed: "Could not initialize Bonnie in this repository.",
        browser_tool_unavailable: "Chrome DevTools is not available. Install Chrome or Chromium.",
        inference_contract_error: "Inference endpoint returned an unexpected response.",
        model_configuration_error: "The model configuration is invalid.",
        model_overloaded: "The model is currently overloaded. Try again later.",
        model_content_filtered: "The response was filtered by the model's content policy.",
    };
    if (rawMessage.length > 0 && rawMessage.length < 200 && isSafeForUser(rawMessage)) {
        return rawMessage;
    }
    return messages[code];
}
function isSafeForUser(message) {
    if (/\/[a-zA-Z]/.test(message)) {
        return false;
    }
    if (/at\s+\S+\s+\(/.test(message)) {
        return false;
    }
    if (/https?:\/\//.test(message)) {
        return false;
    }
    if (message.length > 200) {
        return false;
    }
    return true;
}
function sanitizeDetails(rawMessage) {
    let cleaned = rawMessage.replace(/^\s+at\s+.+$/gm, "").trim();
    if (cleaned.length > 500) {
        cleaned = cleaned.slice(0, 497) + "...";
    }
    return cleaned;
}
//# sourceMappingURL=error-mapping.js.map