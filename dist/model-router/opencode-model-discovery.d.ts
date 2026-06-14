export interface OpenCodeBackedModel {
    value: string;
    providerId: string;
    modelId: string;
    name: string;
    baseUrl?: string;
    envNames: string[];
    source: "opencode-config" | "opencode-catalog";
}
export interface OpenCodeProviderEndpoint {
    providerId: string;
    baseUrl: string;
}
export interface OpenCodeCredentialLookup {
    providerId: string;
    envMap?: Record<string, string | undefined>;
    configFilePaths?: string[];
}
export interface OpenCodeDiscoveryOptions {
    worktreeRoot: string;
    envMap?: Record<string, string | undefined>;
    configFilePaths?: string[];
    includeCatalogModels?: boolean;
    catalog?: OpenCodeCatalog;
    authStore?: OpenCodeAuthStore;
}
export interface OpenCodeCatalogProvider {
    name?: string;
    api?: string;
    env?: string[];
    npm?: string;
    models?: Record<string, {
        name?: string;
        id?: string;
    }>;
}
export type OpenCodeCatalog = Record<string, OpenCodeCatalogProvider>;
export interface OpenCodeAuthEntry {
    type?: string;
    key?: string;
    access?: string;
    refresh?: string;
    expires?: number;
}
export type OpenCodeAuthStore = Record<string, OpenCodeAuthEntry>;
export declare function discoverOpenCodeBackedModels(options: OpenCodeDiscoveryOptions): Promise<OpenCodeBackedModel[]>;
export declare function resolveOpenCodeProviderEndpoint(providerId: string): Promise<OpenCodeProviderEndpoint | null>;
export declare function resolveOpenCodeCredential(lookup: OpenCodeCredentialLookup): Promise<string | null>;
export declare function encodeModelValue(providerId: string, modelId: string): string;
export declare function decodeModelValue(value: string): {
    providerId: string;
    modelId: string;
} | null;
//# sourceMappingURL=opencode-model-discovery.d.ts.map