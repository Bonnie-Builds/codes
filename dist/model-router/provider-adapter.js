import { generateText, stepCountIs, tool } from "ai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { z } from "zod";
import { buildSafeHarnessError } from "../safe-error/error-mapping.js";
import { redactString } from "../safe-error/redaction.js";
import { resolveModelConfigForProvider } from "./model-config.js";
const MAX_PROVIDER_TOOL_STEPS = 1_000;
export async function callProvider(decision, messages, secretResolver, signal, onChunk, tools) {
    try {
        assertNotCancelled(signal);
        const modelConfig = await resolveModelConfigOrNull(decision.providerId);
        if (modelConfig === null) {
            throw new Error(`Provider endpoint not configured for provider "${decision.providerId}".`);
        }
        const credentialHandle = await secretResolver.resolveProviderCredential({
            providerId: decision.providerId,
            credentialName: `${decision.providerId}_api_key`,
            requiredEnv: buildRequiredEnv(decision.providerId),
            purpose: "model-call",
        });
        const apiToken = await credentialHandle.getValue();
        assertNotCancelled(signal);
        const rawResponse = await executeAiSdkCall(modelConfig, decision.modelId, messages, apiToken, signal, onChunk, tools);
        const safeResponse = redactString(rawResponse);
        return safeResponse;
    }
    catch (error) {
        throw buildSafeHarnessError(error, "provider-adapter");
    }
}
async function executeAiSdkCall(modelConfig, modelId, messages, apiToken, signal, onChunk, toolDefinitions) {
    const provider = createOpenAICompatible({
        name: modelConfig.providerId,
        baseURL: modelConfig.baseUrl,
        apiKey: apiToken,
    });
    const baseOptions = {
        model: provider.chatModel(modelId),
        messages: messages.map(toModelMessage),
        abortSignal: signal,
        maxRetries: 0,
        experimental_telemetry: {
            isEnabled: false,
            recordInputs: false,
            recordOutputs: false,
        },
    };
    const aiSdkTools = buildAiSdkTools(toolDefinitions);
    const result = aiSdkTools === undefined
        ? await generateText(baseOptions)
        : await generateText({
            ...baseOptions,
            tools: aiSdkTools,
            toolChoice: "auto",
            stopWhen: stepCountIs(MAX_PROVIDER_TOOL_STEPS),
        });
    process.stderr.write(`[provider-adapter] finishReason=${result.finishReason}, stepCount=${String(result.steps.length)}, maxToolSteps=${String(aiSdkTools === undefined ? 0 : MAX_PROVIDER_TOOL_STEPS)}\n`);
    if (onChunk !== undefined) {
        onChunk(result.text);
    }
    return result.text;
}
function buildAiSdkTools(toolDefinitions) {
    if (toolDefinitions === undefined || toolDefinitions.length === 0) {
        return undefined;
    }
    const aiSdkTools = {};
    for (const definition of toolDefinitions) {
        const toolName = toProviderToolName(definition.descriptor.id);
        aiSdkTools[toolName] = tool({
            description: definition.descriptor.description,
            title: definition.descriptor.name,
            inputSchema: buildToolInputSchema(definition.descriptor),
            execute: async (input, options) => {
                return await definition.execute({
                    toolCallId: options.toolCallId,
                    toolId: definition.descriptor.id,
                    descriptor: definition.descriptor,
                    input,
                });
            },
        });
    }
    return aiSdkTools;
}
export function toProviderToolName(toolId) {
    return toolId
        .replace(/[^a-zA-Z0-9_-]/g, "_")
        .slice(0, 64);
}
function buildToolInputSchema(descriptor) {
    const shape = {};
    for (const [fieldName, fieldDescription] of Object.entries(descriptor.inputSchema)) {
        shape[fieldName] = z.string().describe(fieldDescription);
    }
    for (const [fieldName, fieldDescription] of Object.entries(descriptor.optionalInputSchema ?? {})) {
        shape[fieldName] = z.string().describe(fieldDescription).optional();
    }
    return z.object(shape).catchall(z.string()).transform((value) => {
        const normalized = {};
        for (const [key, entry] of Object.entries(value)) {
            if (typeof entry === "string") {
                normalized[key] = entry;
            }
        }
        return normalized;
    });
}
function toModelMessage(message) {
    return {
        role: message.role,
        content: message.content,
    };
}
async function resolveModelConfigOrNull(providerId) {
    try {
        return await resolveModelConfigForProvider(providerId);
    }
    catch {
        if (providerId === "bonnie-inference") {
            throw new Error("Bonnie inference endpoint is not configured.");
        }
        return null;
    }
}
async function executeHttpCall(modelConfig, modelId, messages, apiToken, signal, onChunk) {
    const url = `${modelConfig.baseUrl}/chat/completions`;
    const body = {
        model: modelId,
        messages,
        stream: modelConfig.streaming,
    };
    const response = await fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiToken}`,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.any([
            signal,
            AbortSignal.timeout(60_000),
        ]),
    });
    if (!response.ok) {
        const errorText = await readResponseBody(response);
        throw new Error(`Provider HTTP ${response.status}: ${errorText.slice(0, 200)}`);
    }
    if (modelConfig.streaming) {
        return await parseStreamingResponse(response, onChunk);
    }
    return await parseNonStreamingResponse(response);
}
async function parseNonStreamingResponse(response) {
    const raw = await response.text();
    let parsed;
    try {
        parsed = JSON.parse(raw);
    }
    catch {
        throw new Error(`Failed to parse provider response: ${raw.slice(0, 200)}`);
    }
    const choices = parsed["choices"];
    if (!Array.isArray(choices) || choices.length === 0) {
        throw new Error("Provider returned no choices in response");
    }
    const firstChoice = choices[0];
    const message = firstChoice["message"];
    if (message === undefined) {
        throw new Error("Provider response missing message field");
    }
    const content = message["content"];
    if (typeof content !== "string") {
        throw new Error("Provider response content is not a string");
    }
    return content;
}
async function parseStreamingResponse(response, onChunk) {
    const reader = response.body?.getReader();
    if (reader === undefined || reader === null) {
        throw new Error("Streaming response has no readable body");
    }
    const decoder = new TextDecoder();
    let accumulated = "";
    let buffer = "";
    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) {
                break;
            }
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() ?? "";
            for (const line of lines) {
                const trimmed = line.trim();
                if (trimmed.length === 0) {
                    continue;
                }
                if (!trimmed.startsWith("data: ")) {
                    continue;
                }
                const dataStr = trimmed.slice(6);
                if (dataStr === "[DONE]") {
                    continue;
                }
                try {
                    const parsed = JSON.parse(dataStr);
                    const choices = parsed["choices"];
                    if (!Array.isArray(choices) || choices.length === 0) {
                        continue;
                    }
                    const firstChoice = choices[0];
                    const delta = firstChoice["delta"];
                    if (delta === undefined) {
                        continue;
                    }
                    const content = delta["content"];
                    if (typeof content === "string" && content.length > 0) {
                        accumulated += content;
                        if (onChunk !== undefined) {
                            onChunk(accumulated);
                        }
                    }
                }
                catch {
                    continue;
                }
            }
        }
    }
    finally {
        reader.releaseLock();
    }
    const remaining = decoder.decode();
    buffer += remaining;
    const finalLines = buffer.split("\n");
    for (const line of finalLines) {
        const trimmed = line.trim();
        if (trimmed.length === 0 || !trimmed.startsWith("data: ")) {
            continue;
        }
        const dataStr = trimmed.slice(6);
        if (dataStr === "[DONE]") {
            continue;
        }
        try {
            const parsed = JSON.parse(dataStr);
            const choices = parsed["choices"];
            if (!Array.isArray(choices) || choices.length === 0) {
                continue;
            }
            const firstChoice = choices[0];
            const delta = firstChoice["delta"];
            if (delta === undefined) {
                continue;
            }
            const content = delta["content"];
            if (typeof content === "string" && content.length > 0) {
                accumulated += content;
                if (onChunk !== undefined) {
                    onChunk(accumulated);
                }
            }
        }
        catch {
            continue;
        }
    }
    return accumulated;
}
async function readResponseBody(response) {
    try {
        const text = await response.text();
        return text.slice(0, 500);
    }
    catch {
        return "(unable to read response body)";
    }
}
export function buildRequiredEnv(providerId) {
    if (providerId === "google-vertex" ||
        providerId === "gcp" ||
        providerId === "google-cloud") {
        return ["GOOGLE_APPLICATION_CREDENTIALS", "GOOGLE_API_KEY"];
    }
    if (providerId === "bonnie-inference") {
        return [
            "BONNIE_INFERENCE_TOKEN",
            "BONNIE_INFERENCE_API_KEY",
        ];
    }
    const upperProvider = providerId.toUpperCase().replace(/-/g, "_");
    return [
        `${upperProvider}_API_KEY`,
        `${upperProvider}_CREDENTIALS`,
        `${upperProvider}_TOKEN`,
    ];
}
function assertNotCancelled(signal) {
    if (signal.aborted) {
        throw new Error(`Model call cancelled: ${signal.reason ?? "aborted by signal"}`);
    }
}
//# sourceMappingURL=provider-adapter.js.map