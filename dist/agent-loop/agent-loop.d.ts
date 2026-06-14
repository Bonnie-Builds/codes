import type { ProviderMessage } from "../model-router/provider-adapter.js";
import type { ProviderToolDefinition, ProviderToolExecutionContext } from "../model-router/provider-adapter.js";
import type { ToolDescriptor } from "../dto/index.js";
import type { HookRegistry } from "./hook-registry.js";
export type AgentLoopReasoningClass = "standard" | "complex" | "specialized";
export interface AgentLoopRunOptions {
    userText: string;
    systemPrompt: string;
    executeModelCall(messages: ProviderMessage[], reasoningClass: AgentLoopReasoningClass, tools?: ProviderToolDefinition[]): Promise<string>;
    executeModelStep?(messages: ProviderMessage[], reasoningClass: AgentLoopReasoningClass): Promise<AgentLoopModelStep>;
    toolDescriptors?: ToolDescriptor[];
    executeToolCall?(context: ProviderToolExecutionContext): Promise<string>;
    reasoningClass?: AgentLoopReasoningClass;
    signal?: AbortSignal;
    maxIterations?: number;
    maxAggregatedToolResultChars?: number;
    hookRegistry?: HookRegistry;
    hookContext?: {
        sessionId: string;
        turnId?: string;
        agentId?: string;
    };
}
export interface AgentLoopToolCall {
    toolCallId: string;
    toolId: string;
    input: Record<string, string>;
}
export type AgentLoopModelStep = {
    kind: "complete";
    text: string;
} | {
    kind: "tool_calls";
    text?: string;
    toolCalls: AgentLoopToolCall[];
};
export interface TranscriptMessage {
    role: "user" | "assistant";
    content: string;
}
export interface AgentLoopSession {
    runTurn(options: AgentLoopRunOptions): Promise<string>;
    getTranscriptSnapshot(): TranscriptMessage[];
    clearTranscript(): void;
}
export interface AgentLoopSessionOptions {
    maxTranscriptMessages?: number;
}
export declare function createAgentLoopSession(options?: AgentLoopSessionOptions): AgentLoopSession;
//# sourceMappingURL=agent-loop.d.ts.map