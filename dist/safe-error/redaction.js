export const SENSITIVE_KEY_PATTERNS = [
    "token",
    "secret",
    "password",
    "passwd",
    "credential",
    "api_key",
    "apikey",
    "api-key",
    "private_key",
    "private-key",
    "access_key",
    "access-key",
    "auth",
    "authorization",
    "bearer",
    "jwt",
    "signature",
    "signed_url",
    "signed-url",
    "refresh_token",
    "refresh-token",
    "client_secret",
    "client-secret",
    "session_key",
    "session-key",
    "oauth",
];
export const INTERNAL_CONTEXT_KEY_PATTERNS = [
    "system_prompt",
    "system-prompt",
    "systemprompt",
    "internal_context",
    "internal-context",
    "internalContext",
    "internal_prompt",
    "internal-prompt",
    "internalPrompt",
    "__harness_internal",
    "harness_internal",
    "harness-internal",
    "non_persisted",
    "non-persisted",
    "nonPersisted",
    "session_scoped",
    "session-scoped",
    "sessionScoped",
    "repo_rules",
    "repo-rules",
    "repoRules",
];
export const SENSITIVE_VALUE_PATTERNS = [
    /"type"\s*:\s*"service_account"/i,
    /"private_key_id"\s*:\s*"[^"]+"/i,
    /"private_key"\s*:\s*"-----BEGIN/i,
    /^eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/,
    /^[A-Za-z0-9+/=]{40,}$/,
    /^sk-[A-Za-z0-9]{32,}$/,
    /^AKIA[0-9A-Z]{16}$/,
    /bearer\s+[A-Za-z0-9\-._~+/]+=*/i,
    /^(mongodb|postgres|mysql|redis):\/\/[^:]+:[^@]+@/i,
    /-----BEGIN\s+(RSA |EC )?PRIVATE KEY-----/,
    /secret.*key.*[A-Za-z0-9/+]{40}/i,
];
const REDACTED_VALUE = "<REDACTED>";
function normalizeKey(key) {
    return key
        .replace(/([a-z])([A-Z])/g, "$1 $2")
        .toLowerCase()
        .replace(/[-_]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}
export function isSensitiveKey(key) {
    const normalizedKey = normalizeKey(key);
    return SENSITIVE_KEY_PATTERNS.some((pattern) => normalizedKey.includes(normalizeKey(pattern)));
}
export function isInternalContextKey(key) {
    const normalizedKey = normalizeKey(key);
    return INTERNAL_CONTEXT_KEY_PATTERNS.some((pattern) => normalizedKey.includes(normalizeKey(pattern)));
}
export function isSensitiveValue(value) {
    return SENSITIVE_VALUE_PATTERNS.some((pattern) => pattern.test(value));
}
export function redactString(input) {
    if (isSensitiveValue(input)) {
        return REDACTED_VALUE;
    }
    let result = input;
    result = result.replace(/bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, `bearer ${REDACTED_VALUE}`);
    result = result.replace(/Authorization\s*:\s*[^\n\r]+/gi, `Authorization: ${REDACTED_VALUE}`);
    result = result.replace(/api[_-]?key\s*[=:]\s*[^\s,;]+/gi, `api_key=${REDACTED_VALUE}`);
    return result;
}
export function redactObject(obj) {
    return redactValue(obj);
}
function redactValue(value) {
    if (value === null || value === undefined) {
        return value;
    }
    if (typeof value === "string") {
        return redactString(value);
    }
    if (typeof value === "number" || typeof value === "boolean") {
        return value;
    }
    if (Array.isArray(value)) {
        return value.map((item) => redactValue(item));
    }
    if (typeof value === "object") {
        const result = {};
        const record = value;
        for (const key of Object.keys(record)) {
            if (isSensitiveKey(key) || isInternalContextKey(key)) {
                result[key] = REDACTED_VALUE;
            }
            else {
                result[key] = redactValue(record[key]);
            }
        }
        return result;
    }
    return value;
}
export function redactAndSerialize(value) {
    try {
        const redacted = redactValue(value);
        return JSON.stringify(redacted);
    }
    catch {
        return JSON.stringify({ error: "unserializable_value", redacted: true });
    }
}
//# sourceMappingURL=redaction.js.map