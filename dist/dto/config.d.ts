import { z } from "zod";
export interface BonnieConfig {
    version: number;
    token?: string;
    trustedRepos: string[];
    memory?: MemoryConfig;
    defaultMemoryEndpoint?: string;
    inference?: InferenceConfig;
    providers?: Record<string, ProviderEndpointConfig>;
}
export interface InferenceConfig {
    baseUrl: string;
    modelName: string;
    apiKey?: string;
}
export interface ProviderEndpointConfig {
    baseUrl: string;
    apiKey?: string;
    streaming?: boolean;
}
export type MemoryMode = "cloud" | "self_hosted" | "local";
export interface MemoryAuthConfig {
    token?: string;
    apiKey?: string;
}
export interface MemoryConfig {
    mode?: MemoryMode;
    endpointUrl?: string;
    auth?: MemoryAuthConfig;
}
export declare const inferenceConfigSchema: z.ZodObject<{
    baseUrl: z.ZodString;
    modelName: z.ZodString;
    apiKey: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const providerEndpointConfigSchema: z.ZodObject<{
    baseUrl: z.ZodString;
    apiKey: z.ZodOptional<z.ZodString>;
    streaming: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>;
export declare const memoryAuthConfigSchema: z.ZodObject<{
    token: z.ZodOptional<z.ZodString>;
    apiKey: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const memoryConfigSchema: z.ZodObject<{
    mode: z.ZodOptional<z.ZodEnum<{
        cloud: "cloud";
        self_hosted: "self_hosted";
        local: "local";
    }>>;
    endpointUrl: z.ZodOptional<z.ZodString>;
    auth: z.ZodOptional<z.ZodObject<{
        token: z.ZodOptional<z.ZodString>;
        apiKey: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const bonnieConfigSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    token: z.ZodOptional<z.ZodString>;
    trustedRepos: z.ZodArray<z.ZodString>;
    memory: z.ZodOptional<z.ZodObject<{
        mode: z.ZodOptional<z.ZodEnum<{
            cloud: "cloud";
            self_hosted: "self_hosted";
            local: "local";
        }>>;
        endpointUrl: z.ZodOptional<z.ZodString>;
        auth: z.ZodOptional<z.ZodObject<{
            token: z.ZodOptional<z.ZodString>;
            apiKey: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
    defaultMemoryEndpoint: z.ZodOptional<z.ZodString>;
    inference: z.ZodOptional<z.ZodObject<{
        baseUrl: z.ZodString;
        modelName: z.ZodString;
        apiKey: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
    providers: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodObject<{
        baseUrl: z.ZodString;
        apiKey: z.ZodOptional<z.ZodString>;
        streaming: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strip>>>;
}, z.core.$strip>;
export interface AuthToken {
    token: string;
}
export declare const authTokenSchema: z.ZodObject<{
    token: z.ZodString;
}, z.core.$strip>;
export interface TrustedRepo {
    path: string;
    approvedAt: string;
}
export declare const trustedRepoEntrySchema: z.ZodObject<{
    path: z.ZodString;
    approvedAt: z.ZodString;
}, z.core.$strip>;
export interface LoginCallback {
    token: string;
}
export declare const loginCallbackSchema: z.ZodObject<{
    token: z.ZodString;
}, z.core.$strip>;
export interface BootstrapReceipt {
    timestamp: string;
    worktreeRoot: string;
    graphifyStatus: "initialized" | "unavailable" | "skipped";
    mempalaceStatus: "initialized" | "unavailable" | "skipped";
    manifestChecksum: string;
    agentCount: number;
    warnings: string[];
}
export declare const bootstrapReceiptSchema: z.ZodObject<{
    timestamp: z.ZodString;
    worktreeRoot: z.ZodString;
    graphifyStatus: z.ZodEnum<{
        initialized: "initialized";
        unavailable: "unavailable";
        skipped: "skipped";
    }>;
    mempalaceStatus: z.ZodEnum<{
        initialized: "initialized";
        unavailable: "unavailable";
        skipped: "skipped";
    }>;
    manifestChecksum: z.ZodString;
    agentCount: z.ZodNumber;
    warnings: z.ZodArray<z.ZodString>;
}, z.core.$strip>;
//# sourceMappingURL=config.d.ts.map