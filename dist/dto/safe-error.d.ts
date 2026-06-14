import { z } from "zod";
export declare const SAFE_ERROR_CODES: readonly ["configuration_missing", "permission_denied", "tool_failed", "model_unavailable", "cancelled", "protocol_error", "login_timeout", "browser_unavailable", "auth_failed", "config_write_failed", "repo_not_trusted", "bootstrap_failed", "browser_tool_unavailable", "inference_contract_error", "model_configuration_error", "model_overloaded", "model_content_filtered"];
export type SafeErrorCode = (typeof SAFE_ERROR_CODES)[number];
export declare const safeErrorCodeSchema: z.ZodEnum<{
    auth_failed: "auth_failed";
    configuration_missing: "configuration_missing";
    permission_denied: "permission_denied";
    tool_failed: "tool_failed";
    model_unavailable: "model_unavailable";
    cancelled: "cancelled";
    protocol_error: "protocol_error";
    login_timeout: "login_timeout";
    browser_unavailable: "browser_unavailable";
    config_write_failed: "config_write_failed";
    repo_not_trusted: "repo_not_trusted";
    bootstrap_failed: "bootstrap_failed";
    browser_tool_unavailable: "browser_tool_unavailable";
    inference_contract_error: "inference_contract_error";
    model_configuration_error: "model_configuration_error";
    model_overloaded: "model_overloaded";
    model_content_filtered: "model_content_filtered";
}>;
export interface SafeErrorSummary {
    message: string;
    code: SafeErrorCode;
    source?: string;
}
export declare const safeErrorSummarySchema: z.ZodObject<{
    message: z.ZodString;
    code: z.ZodEnum<{
        auth_failed: "auth_failed";
        configuration_missing: "configuration_missing";
        permission_denied: "permission_denied";
        tool_failed: "tool_failed";
        model_unavailable: "model_unavailable";
        cancelled: "cancelled";
        protocol_error: "protocol_error";
        login_timeout: "login_timeout";
        browser_unavailable: "browser_unavailable";
        config_write_failed: "config_write_failed";
        repo_not_trusted: "repo_not_trusted";
        bootstrap_failed: "bootstrap_failed";
        browser_tool_unavailable: "browser_tool_unavailable";
        inference_contract_error: "inference_contract_error";
        model_configuration_error: "model_configuration_error";
        model_overloaded: "model_overloaded";
        model_content_filtered: "model_content_filtered";
    }>;
    source: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export interface SafeHarnessError {
    code: SafeErrorCode;
    summary: SafeErrorSummary;
    details?: string;
    timestamp: string;
    version: number;
}
export declare const safeHarnessErrorSchema: z.ZodObject<{
    code: z.ZodEnum<{
        auth_failed: "auth_failed";
        configuration_missing: "configuration_missing";
        permission_denied: "permission_denied";
        tool_failed: "tool_failed";
        model_unavailable: "model_unavailable";
        cancelled: "cancelled";
        protocol_error: "protocol_error";
        login_timeout: "login_timeout";
        browser_unavailable: "browser_unavailable";
        config_write_failed: "config_write_failed";
        repo_not_trusted: "repo_not_trusted";
        bootstrap_failed: "bootstrap_failed";
        browser_tool_unavailable: "browser_tool_unavailable";
        inference_contract_error: "inference_contract_error";
        model_configuration_error: "model_configuration_error";
        model_overloaded: "model_overloaded";
        model_content_filtered: "model_content_filtered";
    }>;
    summary: z.ZodObject<{
        message: z.ZodString;
        code: z.ZodEnum<{
            auth_failed: "auth_failed";
            configuration_missing: "configuration_missing";
            permission_denied: "permission_denied";
            tool_failed: "tool_failed";
            model_unavailable: "model_unavailable";
            cancelled: "cancelled";
            protocol_error: "protocol_error";
            login_timeout: "login_timeout";
            browser_unavailable: "browser_unavailable";
            config_write_failed: "config_write_failed";
            repo_not_trusted: "repo_not_trusted";
            bootstrap_failed: "bootstrap_failed";
            browser_tool_unavailable: "browser_tool_unavailable";
            inference_contract_error: "inference_contract_error";
            model_configuration_error: "model_configuration_error";
            model_overloaded: "model_overloaded";
            model_content_filtered: "model_content_filtered";
        }>;
        source: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
    details: z.ZodOptional<z.ZodString>;
    timestamp: z.ZodString;
    version: z.ZodNumber;
}, z.core.$strip>;
//# sourceMappingURL=safe-error.d.ts.map