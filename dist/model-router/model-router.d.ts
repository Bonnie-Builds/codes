import type { ModelRouteDecision, HarnessModelRoutingConfig, BonnieHarnessManifest, SecretResolver } from "../dto/index.js";
import type { LogSink } from "../observability/log-sink.js";
import type { ProviderMessage } from "./provider-adapter.js";
import type { ProviderToolDefinition } from "./provider-adapter.js";
import type { StreamingCallback } from "./provider-adapter.js";
import type { ModelRouter } from "../session/model-router-stub.js";
export interface ModelRouterOptions {
    config: HarnessModelRoutingConfig;
    logSink: LogSink;
    secretResolver?: SecretResolver;
    manifest?: BonnieHarnessManifest;
    callProvider?: (decision: ModelRouteDecision, messages: ProviderMessage[], secretResolver: SecretResolver, signal: AbortSignal, onChunk?: StreamingCallback, tools?: ProviderToolDefinition[]) => Promise<string>;
}
export declare function createModelRouter(options: ModelRouterOptions): ModelRouter;
//# sourceMappingURL=model-router.d.ts.map