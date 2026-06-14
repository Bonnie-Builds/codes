import type { SafeErrorCode, SafeErrorSummary, SafeHarnessError } from "../dto/safe-error.js";
export declare function mapExceptionToSafeErrorCode(error: unknown): SafeErrorCode;
export declare function buildSafeErrorSummary(code: SafeErrorCode, message: string, source?: string): SafeErrorSummary;
export declare function buildSafeHarnessError(error: unknown, source?: string, version?: number): SafeHarnessError;
//# sourceMappingURL=error-mapping.d.ts.map