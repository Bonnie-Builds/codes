import type { MemoryQueryResult, MemoryErrorEnvelope, MemoryConfig, MemoryIndexStatus, MemoryIndexAccepted } from "../dto/index.js";
export interface MemoryExplainResult {
    queryId: string;
    repoId: string;
    explanation: string;
    citations?: MemoryQueryResult["citations"];
    totalResults?: number;
    queryTimeMs?: number;
}
export type ExplainRequestBody = {
    repoId: string;
    query: string;
    branch?: string;
};
export interface MemoryHealthResponse {
    mode: string;
    version: string;
    status: string;
}
export interface MemoryClientConfig {
    endpointUrl?: string;
    token?: string;
}
export type MemoryEndpointSource = "explicit" | "env" | "config";
export interface MemoryEndpointResolutionInput {
    explicitEndpointUrl?: string;
    envEndpointUrl?: string;
    persistedMemory?: MemoryConfig;
}
export type MemoryEndpointResolution = {
    ok: true;
    endpointUrl: string;
    source: MemoryEndpointSource;
} | {
    ok: false;
    error: MemoryErrorEnvelope;
};
export declare class MemoryClient {
    private readonly explicitEndpointUrl;
    private token;
    constructor(config?: MemoryClientConfig);
    query(params: {
        repoId: string;
        query: string;
        branch?: string;
        maxCitations?: number;
    }): Promise<MemoryQueryResult | MemoryErrorEnvelope>;
    explain(params: {
        repoId: string;
        query: string;
        branch?: string;
    }): Promise<MemoryExplainResult | MemoryErrorEnvelope>;
    indexStatus(jobId: string): Promise<MemoryIndexStatus | MemoryErrorEnvelope>;
    index(params: {
        repoId: string;
        branch?: string;
        ref?: string;
        scopes?: string[];
        force?: boolean;
        localPath?: string;
    }): Promise<MemoryIndexAccepted | MemoryErrorEnvelope>;
    health(): Promise<MemoryHealthResponse | MemoryErrorEnvelope>;
    private get;
    private post;
    private request;
    private getAuthHeaders;
    private resolveEndpoint;
    private handleHttpError;
    private handleNetworkError;
}
export declare function resolveMemoryEndpointUrl(input: MemoryEndpointResolutionInput): MemoryEndpointResolution;
//# sourceMappingURL=memory-client.d.ts.map