export declare const SENSITIVE_KEY_PATTERNS: readonly string[];
export declare const INTERNAL_CONTEXT_KEY_PATTERNS: readonly string[];
export declare const SENSITIVE_VALUE_PATTERNS: readonly RegExp[];
export declare function isSensitiveKey(key: string): boolean;
export declare function isInternalContextKey(key: string): boolean;
export declare function isSensitiveValue(value: string): boolean;
export declare function redactString(input: string): string;
export declare function redactObject<T extends Record<string, unknown>>(obj: T): T;
export declare function redactAndSerialize(value: unknown): string;
//# sourceMappingURL=redaction.d.ts.map