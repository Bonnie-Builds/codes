export function createToolRouterStub() {
    return {
        async executeTool(request, _signal) {
            return {
                success: true,
                output: `[stub] Tool ${request.toolId} called successfully`,
                completedAt: new Date().toISOString(),
            };
        },
    };
}
//# sourceMappingURL=tool-router-stub.js.map