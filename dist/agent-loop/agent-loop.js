import { redactString } from "../safe-error/redaction.js";
import { buildHookPayload } from "./hook-registry.js";
const DEFAULT_MAX_TRANSCRIPT_MESSAGES = 24;
const DEFAULT_MAX_ITERATIONS = 1_000;
const DEFAULT_MAX_AGGREGATED_TOOL_RESULT_CHARS = 24_000;
export function createAgentLoopSession(options = {}) {
    const maxTranscriptMessages = normalizeMaxTranscriptMessages(options.maxTranscriptMessages);
    const transcript = [];
    async function runTurn(optionsForTurn) {
        const reasoningClass = optionsForTurn.reasoningClass ?? "standard";
        const signal = optionsForTurn.signal ?? new AbortController().signal;
        await runTurnHook("pre-turn", optionsForTurn, signal);
        const modelMessages = buildModelMessages(optionsForTurn.systemPrompt, transcript, optionsForTurn.userText);
        const assistantText = optionsForTurn.executeModelStep === undefined
            ? await runSingleModelCall(optionsForTurn, modelMessages, reasoningClass)
            : await runBonnieOwnedToolLoop(optionsForTurn, modelMessages, reasoningClass, signal);
        transcript.push({ role: "user", content: optionsForTurn.userText }, { role: "assistant", content: assistantText });
        trimTranscript(transcript, maxTranscriptMessages);
        await runTurnHook("post-turn", optionsForTurn, signal, assistantText);
        return assistantText;
    }
    function getTranscriptSnapshot() {
        return transcript.map((message) => ({ ...message }));
    }
    function clearTranscript() {
        transcript.splice(0, transcript.length);
    }
    return {
        runTurn,
        getTranscriptSnapshot,
        clearTranscript,
    };
}
async function runSingleModelCall(optionsForTurn, modelMessages, reasoningClass) {
    const tools = buildProviderToolDefinitions(optionsForTurn);
    return await optionsForTurn.executeModelCall(modelMessages, reasoningClass, tools);
}
async function runBonnieOwnedToolLoop(optionsForTurn, modelMessages, reasoningClass, signal) {
    const executeModelStep = optionsForTurn.executeModelStep;
    if (executeModelStep === undefined) {
        throw new Error("Missing Bonnie-owned model step executor");
    }
    const maxIterations = normalizeBound(optionsForTurn.maxIterations, DEFAULT_MAX_ITERATIONS, 1);
    const maxAggregatedToolResultChars = normalizeBound(optionsForTurn.maxAggregatedToolResultChars, DEFAULT_MAX_AGGREGATED_TOOL_RESULT_CHARS, 1_024);
    const workingMessages = [...modelMessages];
    let aggregatedToolResultChars = 0;
    for (let iteration = 0; iteration < maxIterations; iteration += 1) {
        assertNotAborted(signal);
        const step = await executeModelStep(workingMessages, reasoningClass);
        assertNotAborted(signal);
        if (step.kind === "complete") {
            return redactString(step.text);
        }
        if (step.toolCalls.length === 0) {
            throw new Error("Model requested tool iteration without tool calls");
        }
        if (step.text !== undefined && step.text.trim().length > 0) {
            workingMessages.push({ role: "assistant", content: redactString(step.text) });
        }
        for (const toolCall of step.toolCalls) {
            assertNotAborted(signal);
            const descriptor = findToolDescriptor(optionsForTurn.toolDescriptors, toolCall.toolId);
            if (descriptor === undefined) {
                throw new Error(`Unknown model-requested tool: ${toolCall.toolId}`);
            }
            if (optionsForTurn.executeToolCall === undefined) {
                throw new Error("Model requested a tool, but no Bonnie tool executor is available");
            }
            const output = await optionsForTurn.executeToolCall({
                toolCallId: toolCall.toolCallId,
                toolId: toolCall.toolId,
                descriptor,
                input: toolCall.input,
            });
            const safeOutput = redactString(output);
            const boundedOutput = boundToolOutput(safeOutput, maxAggregatedToolResultChars - aggregatedToolResultChars);
            aggregatedToolResultChars += boundedOutput.length;
            if (aggregatedToolResultChars > maxAggregatedToolResultChars) {
                throw new Error("Agent loop aggregated tool result limit reached");
            }
            workingMessages.push({
                role: "user",
                content: `Tool result for ${toolCall.toolId} (${toolCall.toolCallId}):\n${boundedOutput}`,
            });
        }
    }
    throw new Error("Agent loop max iteration limit reached");
}
function buildProviderToolDefinitions(optionsForTurn) {
    if (optionsForTurn.toolDescriptors === undefined ||
        optionsForTurn.toolDescriptors.length === 0 ||
        optionsForTurn.executeToolCall === undefined) {
        return undefined;
    }
    const executeToolCall = optionsForTurn.executeToolCall;
    return optionsForTurn.toolDescriptors.map((descriptor) => ({
        descriptor,
        execute: async (context) => {
            return await executeToolCall(context);
        },
    }));
}
function buildModelMessages(systemPrompt, transcript, userText) {
    return [
        { role: "system", content: systemPrompt },
        ...transcript.map(toProviderMessage),
        { role: "user", content: userText },
    ];
}
async function runTurnHook(event, optionsForTurn, signal, summary) {
    const hookRegistry = optionsForTurn.hookRegistry;
    const hookContext = optionsForTurn.hookContext;
    if (hookRegistry === undefined || hookContext === undefined) {
        return;
    }
    const result = await hookRegistry.run(buildHookPayload({
        event,
        sessionId: hookContext.sessionId,
        turnId: hookContext.turnId,
        agentId: hookContext.agentId,
        summary,
        details: { userTextLength: String(optionsForTurn.userText.length) },
    }), signal);
    if (result.blocked) {
        throw new Error(`${event} hook failed`);
    }
}
function findToolDescriptor(descriptors, toolId) {
    return descriptors?.find((descriptor) => descriptor.id === toolId);
}
function boundToolOutput(output, remainingChars) {
    if (remainingChars <= 0) {
        return "";
    }
    if (output.length <= remainingChars) {
        return output;
    }
    if (remainingChars <= 16) {
        return output.slice(0, remainingChars);
    }
    return `${output.slice(0, remainingChars - 15)}...[truncated]`;
}
function normalizeBound(value, defaultValue, minimum) {
    if (value === undefined || !Number.isFinite(value) || value < minimum) {
        return defaultValue;
    }
    return Math.floor(value);
}
function assertNotAborted(signal) {
    if (signal.aborted) {
        throw new Error("Agent loop cancelled");
    }
}
function toProviderMessage(message) {
    return {
        role: message.role,
        content: message.content,
    };
}
function normalizeMaxTranscriptMessages(value) {
    if (value === undefined || !Number.isFinite(value) || value < 2) {
        return DEFAULT_MAX_TRANSCRIPT_MESSAGES;
    }
    return Math.floor(value);
}
function trimTranscript(transcript, maxTranscriptMessages) {
    const overflow = transcript.length - maxTranscriptMessages;
    if (overflow <= 0) {
        return;
    }
    transcript.splice(0, overflow);
}
//# sourceMappingURL=agent-loop.js.map