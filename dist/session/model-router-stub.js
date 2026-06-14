export function createModelRouterStub() {
    return {
        async routeModel(request, _signal) {
            return {
                sessionId: request.sessionId,
                turnId: request.turnId,
                providerId: "stub-provider",
                modelId: "stub-model",
                reasoningClass: request.reasoningClass,
                routingReason: "stub_default",
                decidedAt: new Date().toISOString(),
            };
        },
        async executeModel(_decision, messages, _signal, _tools) {
            const promptPreview = messages
                .map((m) => `${m.role}: ${m.content.slice(0, 50)}`)
                .join(" | ");
            return `[stub] Model response to: ${promptPreview}`;
        },
    };
}
//# sourceMappingURL=model-router-stub.js.map