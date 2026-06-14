#!/usr/bin/env node
export interface StartLocalOptions {
    port?: number;
    authStrategy?: string;
    staticToken?: string;
}
export declare function startLocalMemory(options?: StartLocalOptions): Promise<void>;
//# sourceMappingURL=start-local.d.ts.map