import { z } from "zod";
export const SAFE_ERROR_CODES = [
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
];
export const safeErrorCodeSchema = z.enum(SAFE_ERROR_CODES);
export const safeErrorSummarySchema = z.object({
    message: z.string(),
    code: safeErrorCodeSchema,
    source: z.string().optional(),
});
export const safeHarnessErrorSchema = z.object({
    code: safeErrorCodeSchema,
    summary: safeErrorSummarySchema,
    details: z.string().optional(),
    timestamp: z.string(),
    version: z.number(),
});
//# sourceMappingURL=safe-error.js.map