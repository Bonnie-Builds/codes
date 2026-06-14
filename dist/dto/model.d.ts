import { z } from "zod";
import type { ReceiptId } from "./ids.js";
export interface ModelRouteRequest {
    sessionId: string;
    turnId: string;
    agentId: string;
    skillId?: string;
    reasoningClass: "standard" | "complex" | "specialized";
    purpose: string;
    requestedAt: string;
}
export declare const modelRouteRequestSchema: z.ZodObject<{
    sessionId: z.ZodString;
    turnId: z.ZodString;
    agentId: z.ZodString;
    skillId: z.ZodOptional<z.ZodString>;
    reasoningClass: z.ZodEnum<{
        standard: "standard";
        complex: "complex";
        specialized: "specialized";
    }>;
    purpose: z.ZodString;
    requestedAt: z.ZodString;
}, z.core.$strip>;
export interface ModelRouteDecision {
    sessionId: string;
    turnId: string;
    providerId: string;
    modelId: string;
    reasoningClass: "standard" | "complex" | "specialized";
    routingReason: string;
    overrideSource?: string;
    decidedAt: string;
}
export declare const modelRouteDecisionSchema: z.ZodObject<{
    sessionId: z.ZodString;
    turnId: z.ZodString;
    providerId: z.ZodString;
    modelId: z.ZodString;
    reasoningClass: z.ZodEnum<{
        standard: "standard";
        complex: "complex";
        specialized: "specialized";
    }>;
    routingReason: z.ZodString;
    overrideSource: z.ZodOptional<z.ZodString>;
    decidedAt: z.ZodString;
}, z.core.$strip>;
export interface ModelCallReceipt {
    id: string;
    receiptId: ReceiptId;
    providerId: string;
    modelId: string;
    reasoningClass: "standard" | "complex" | "specialized";
    routingReason: string;
    overrideSource?: string;
    success: boolean;
    errorCode?: string;
    resultSummary: string;
    loggedAt: string;
    version: number;
}
export declare const modelCallReceiptSchema: z.ZodObject<{
    id: z.ZodString;
    receiptId: z.ZodObject<{
        sessionId: z.ZodString;
        turnId: z.ZodString;
        entityId: z.ZodString;
    }, z.core.$strip>;
    providerId: z.ZodString;
    modelId: z.ZodString;
    reasoningClass: z.ZodEnum<{
        standard: "standard";
        complex: "complex";
        specialized: "specialized";
    }>;
    routingReason: z.ZodString;
    overrideSource: z.ZodOptional<z.ZodString>;
    success: z.ZodBoolean;
    errorCode: z.ZodOptional<z.ZodString>;
    resultSummary: z.ZodString;
    loggedAt: z.ZodString;
    version: z.ZodNumber;
}, z.core.$strip>;
export declare function buildModelCallReceipt(sessionId: string, turnId: string, providerId: string, modelId: string, reasoningClass: "standard" | "complex" | "specialized", routingReason: string, success: boolean, resultSummary: string, version: number, overrideSource?: string, errorCode?: string): ModelCallReceipt;
export interface ModelRouteRef {
    providerId: string;
    modelId: string;
    reasoningClass: "standard" | "complex" | "specialized";
}
export declare const modelRouteRefSchema: z.ZodObject<{
    providerId: z.ZodString;
    modelId: z.ZodString;
    reasoningClass: z.ZodEnum<{
        standard: "standard";
        complex: "complex";
        specialized: "specialized";
    }>;
}, z.core.$strip>;
export interface ModelRouteRule {
    id: string;
    match: {
        agentId?: string;
        skillId?: string;
        commandId?: string;
        reasoningClass?: "standard" | "complex" | "specialized";
    };
    route: ModelRouteRef;
}
export declare const modelRouteRuleSchema: z.ZodObject<{
    id: z.ZodString;
    match: z.ZodObject<{
        agentId: z.ZodOptional<z.ZodString>;
        skillId: z.ZodOptional<z.ZodString>;
        commandId: z.ZodOptional<z.ZodString>;
        reasoningClass: z.ZodOptional<z.ZodEnum<{
            standard: "standard";
            complex: "complex";
            specialized: "specialized";
        }>>;
    }, z.core.$strip>;
    route: z.ZodObject<{
        providerId: z.ZodString;
        modelId: z.ZodString;
        reasoningClass: z.ZodEnum<{
            standard: "standard";
            complex: "complex";
            specialized: "specialized";
        }>;
    }, z.core.$strip>;
}, z.core.$strip>;
export interface ProviderCredentialRef {
    providerId: string;
    source: "environment" | "secret-manager";
    env?: string[];
    secretRef?: string;
}
export declare const providerCredentialRefSchema: z.ZodObject<{
    providerId: z.ZodString;
    source: z.ZodEnum<{
        environment: "environment";
        "secret-manager": "secret-manager";
    }>;
    env: z.ZodOptional<z.ZodArray<z.ZodString>>;
    secretRef: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export interface HarnessModelRoutingConfig {
    version: number;
    defaults: ModelRouteRef;
    routes: ModelRouteRule[];
    providerCredentials: ProviderCredentialRef[];
}
export declare const harnessModelRoutingConfigSchema: z.ZodObject<{
    version: z.ZodNumber;
    defaults: z.ZodObject<{
        providerId: z.ZodString;
        modelId: z.ZodString;
        reasoningClass: z.ZodEnum<{
            standard: "standard";
            complex: "complex";
            specialized: "specialized";
        }>;
    }, z.core.$strip>;
    routes: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        match: z.ZodObject<{
            agentId: z.ZodOptional<z.ZodString>;
            skillId: z.ZodOptional<z.ZodString>;
            commandId: z.ZodOptional<z.ZodString>;
            reasoningClass: z.ZodOptional<z.ZodEnum<{
                standard: "standard";
                complex: "complex";
                specialized: "specialized";
            }>>;
        }, z.core.$strip>;
        route: z.ZodObject<{
            providerId: z.ZodString;
            modelId: z.ZodString;
            reasoningClass: z.ZodEnum<{
                standard: "standard";
                complex: "complex";
                specialized: "specialized";
            }>;
        }, z.core.$strip>;
    }, z.core.$strip>>;
    providerCredentials: z.ZodArray<z.ZodObject<{
        providerId: z.ZodString;
        source: z.ZodEnum<{
            environment: "environment";
            "secret-manager": "secret-manager";
        }>;
        env: z.ZodOptional<z.ZodArray<z.ZodString>>;
        secretRef: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export interface ProviderCredentialRequest {
    providerId: string;
    credentialName: string;
    requiredEnv: string[];
    purpose: "model-call" | "mcp-server";
}
export declare const providerCredentialRequestSchema: z.ZodObject<{
    providerId: z.ZodString;
    credentialName: z.ZodString;
    requiredEnv: z.ZodArray<z.ZodString>;
    purpose: z.ZodEnum<{
        "model-call": "model-call";
        "mcp-server": "mcp-server";
    }>;
}, z.core.$strip>;
export interface ProviderCredentialHandle {
    providerId: string;
    credentialName: string;
    source: "environment" | "secret-manager";
    redactedSummary: string;
}
export interface SecretResolver {
    resolveProviderCredential(request: ProviderCredentialRequest): Promise<ProviderCredentialHandle & {
        getValue(): Promise<string>;
    }>;
}
export declare const providerCredentialHandleSchema: z.ZodObject<{
    providerId: z.ZodString;
    credentialName: z.ZodString;
    source: z.ZodEnum<{
        environment: "environment";
        "secret-manager": "secret-manager";
    }>;
    redactedSummary: z.ZodString;
}, z.core.$strip>;
//# sourceMappingURL=model.d.ts.map