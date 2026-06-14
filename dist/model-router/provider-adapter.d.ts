import type { ModelRouteDecision, SecretResolver, ToolDescriptor } from "../dto/index.js";
export type ProviderMessageRole = "system" | "user" | "assistant";
export interface ProviderMessage {
    role: ProviderMessageRole;
    content: string;
}
export type ProviderToolInput = Record<string, string>;
export interface ProviderToolExecutionContext {
    toolCallId: string;
    toolId: string;
    descriptor: ToolDescriptor;
    input: ProviderToolInput;
}
export interface ProviderToolDefinition {
    descriptor: ToolDescriptor;
    execute(context: ProviderToolExecutionContext): Promise<string>;
}
export type StreamingCallback = (chunkText: string) => void;
export declare function callProvider(decision: ModelRouteDecision, messages: ProviderMessage[], secretResolver: SecretResolver, signal: AbortSignal, onChunk?: StreamingCallback, tools?: ProviderToolDefinition[]): Promise<string>;
export declare function toProviderToolName(toolId: string): string;
export declare function buildRequiredEnv(providerId: string): string[];
//# sourceMappingURL=provider-adapter.d.ts.map