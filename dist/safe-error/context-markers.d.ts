export declare const NON_PERSISTED_MARKER: "__harness_internal_non_persisted__";
export declare const SESSION_SCOPED_MARKER: "__harness_internal_session_scoped__";
export interface NonPersisted<T extends Record<string, unknown>> {
    [key: string]: unknown;
    __harness_internal_non_persisted__: true;
}
export interface SessionScoped<T extends Record<string, unknown>> {
    [key: string]: unknown;
    __harness_internal_session_scoped__: true;
}
export declare function markAsNonPersisted<T extends Record<string, unknown>>(obj: T): T & NonPersisted<T>;
export declare function markAsSessionScoped<T extends Record<string, unknown>>(obj: T): T & SessionScoped<T>;
export declare function isNonPersisted(obj: Record<string, unknown>): boolean;
export declare function isSessionScoped(obj: Record<string, unknown>): boolean;
export declare function stripContextMarkers<T extends Record<string, unknown>>(obj: T): T;
export declare function assertNotPersisted(obj: Record<string, unknown>): void;
export declare function assertNotSessionScoped(obj: Record<string, unknown>): void;
//# sourceMappingURL=context-markers.d.ts.map