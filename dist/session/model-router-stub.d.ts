import type { ModelRouteRequest, ModelRouteDecision } from "../dto/index.js";
import type { ProviderMessage } from "../model-router/provider-adapter.js";
import type { ProviderToolDefinition } from "../model-router/provider-adapter.js";
export interface ModelRouter {
    routeModel(request: ModelRouteRequest, signal: AbortSignal): Promise<ModelRouteDecision>;
    executeModel(decision: ModelRouteDecision, messages: ProviderMessage[], signal: AbortSignal, tools?: ProviderToolDefinition[]): Promise<string>;
}
export declare function createModelRouterStub(): ModelRouter;
//# sourceMappingURL=model-router-stub.d.ts.map