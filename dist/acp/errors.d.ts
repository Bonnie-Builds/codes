import type { SafeHarnessError } from "../dto/safe-error.js";
import type { ErrorResponse } from "@agentclientprotocol/sdk/dist/jsonrpc.js";
export declare const JSONRPC_ERROR_CODES: {
    readonly PARSE_ERROR: -32700;
    readonly INVALID_REQUEST: -32600;
    readonly METHOD_NOT_FOUND: -32601;
    readonly INVALID_PARAMS: -32602;
    readonly INTERNAL_ERROR: -32603;
    readonly SERVER_ERROR_MIN: -32000;
    readonly SERVER_ERROR_MAX: -32099;
};
export declare function buildJsonRpcError(id: string | number | null, error: SafeHarnessError): ErrorResponse;
export declare function buildMethodNotFoundError(id: string | number | null, method: string): ErrorResponse;
export declare function buildInvalidParamsError(id: string | number | null, message: string): ErrorResponse;
export declare function buildInvalidRequestError(): ErrorResponse;
export declare function buildParseError(): ErrorResponse;
export declare function buildInternalError(id: string | number | null, message?: string): ErrorResponse;
//# sourceMappingURL=errors.d.ts.map