import type { ToolCallRequest, ToolCallResult } from "../dto/index.js";
export interface ToolRouter {
    executeTool(request: ToolCallRequest, signal: AbortSignal): Promise<ToolCallResult>;
}
export declare function createToolRouterStub(): ToolRouter;
//# sourceMappingURL=tool-router-stub.d.ts.map