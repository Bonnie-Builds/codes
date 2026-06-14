export interface ModelConfig {
    providerId: string;
    modelName: string;
    baseUrl: string;
    streaming: boolean;
}
export interface AvailableModelOption {
    value: string;
    providerId: string;
    modelId: string;
    name: string;
    source: "bonnie-inference" | "opencode-config" | "opencode-catalog";
}
export declare function resolveModelConfig(): Promise<ModelConfig>;
export declare function resolveModelConfigForProvider(providerId: string): Promise<ModelConfig>;
export declare function discoverAvailableModelOptions(worktreeRoot: string, envMap?: Record<string, string | undefined>): Promise<AvailableModelOption[]>;
export declare function defaultModelValue(): string;
//# sourceMappingURL=model-config.d.ts.map