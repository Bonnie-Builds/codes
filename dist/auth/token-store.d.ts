import type { BonnieConfig, InferenceConfig, MemoryConfig, MemoryMode } from "../dto/config.js";
export declare function loadConfig(): Promise<BonnieConfig>;
export declare function loadToken(): Promise<string | null>;
export declare function saveToken(token: string): Promise<void>;
export declare function deleteToken(): Promise<void>;
export declare function isRepoTrusted(absolutePath: string): Promise<boolean>;
export declare function trustRepo(absolutePath: string): Promise<void>;
export declare function loadInferenceConfig(): Promise<InferenceConfig | undefined>;
export declare function loadMemoryConfig(): Promise<MemoryConfig | undefined>;
export declare function saveMemoryEndpointConfig(options: {
    endpointUrl: string;
    mode: MemoryMode;
}): Promise<void>;
export declare function getConfigDir(): string;
//# sourceMappingURL=token-store.d.ts.map