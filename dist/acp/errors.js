export const JSONRPC_ERROR_CODES = {
    PARSE_ERROR: -32700,
    INVALID_REQUEST: -32600,
    METHOD_NOT_FOUND: -32601,
    INVALID_PARAMS: -32602,
    INTERNAL_ERROR: -32603,
    SERVER_ERROR_MIN: -32000,
    SERVER_ERROR_MAX: -32099,
};
const SAFE_CODE_TO_JSONRPC = {
    configuration_missing: -32001,
    permission_denied: -32002,
    tool_failed: -32003,
    model_unavailable: -32004,
    cancelled: -32005,
    protocol_error: -32006,
    login_timeout: -32007,
    browser_unavailable: -32008,
    auth_failed: -32009,
    config_write_failed: -32010,
    repo_not_trusted: -32011,
    bootstrap_failed: -32012,
    browser_tool_unavailable: -32013,
    inference_contract_error: -32014,
    model_configuration_error: -32015,
    model_overloaded: -32016,
    model_content_filtered: -32017,
};
const SAFE_CODE_MESSAGES = {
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
export function buildJsonRpcError(id, error) {
    return {
        code: SAFE_CODE_TO_JSONRPC[error.code] ?? JSONRPC_ERROR_CODES.INTERNAL_ERROR,
        message: SAFE_CODE_MESSAGES[error.code] ?? "An unexpected error occurred",
        data: {
            safeErrorCode: error.code,
        },
    };
}
export function buildMethodNotFoundError(id, method) {
    return {
        code: JSONRPC_ERROR_CODES.METHOD_NOT_FOUND,
        message: `Method not found: ${method}`,
    };
}
export function buildInvalidParamsError(id, message) {
    return {
        code: JSONRPC_ERROR_CODES.INVALID_PARAMS,
        message,
    };
}
export function buildInvalidRequestError() {
    return {
        code: JSONRPC_ERROR_CODES.INVALID_REQUEST,
        message: "Invalid request: missing jsonrpc version or method",
    };
}
export function buildParseError() {
    return {
        code: JSONRPC_ERROR_CODES.PARSE_ERROR,
        message: "Parse error",
    };
}
export function buildInternalError(id, message) {
    return {
        code: JSONRPC_ERROR_CODES.INTERNAL_ERROR,
        message: message ?? "Internal error",
    };
}
//# sourceMappingURL=errors.js.map