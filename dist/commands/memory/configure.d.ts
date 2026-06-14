import type { MemoryMode } from "../../dto/index.js";
export interface ConfigureMemoryOptions {
    endpointUrl: string;
    mode?: MemoryMode;
}
export declare function configureMemoryEndpoint(options: ConfigureMemoryOptions): Promise<void>;
//# sourceMappingURL=configure.d.ts.map