import { createModelCallReceipt } from "../observability/log-sink.js";
import { buildSafeHarnessError } from "../safe-error/error-mapping.js";
import { resolveModelRoute } from "./route-resolver.js";
import { callProvider } from "./provider-adapter.js";
import { createEnvSecretResolver } from "./credential-resolver.js";
export function createModelRouter(options) {
    const secretResolver = options.secretResolver ?? createEnvSecretResolver();
    const config = options.config;
    const manifest = options.manifest;
    const logSink = options.logSink;
    const providerCall = options.callProvider ?? callProvider;
    return {
        async routeModel(request, signal) {
            if (signal.aborted) {
                throw buildSafeHarnessError(new Error("Model route cancelled: aborted by signal"), "model-router");
            }
            const decision = resolveModelRoute(request, config, manifest);
            logSink.logDebug("model_route_decision", {
                sessionId: decision.sessionId,
                turnId: decision.turnId,
                providerId: decision.providerId,
                modelId: decision.modelId,
                reasoningClass: decision.reasoningClass,
                routingReason: decision.routingReason,
                overrideSource: decision.overrideSource ?? "none",
                decidedAt: decision.decidedAt,
            });
            return decision;
        },
        async executeModel(decision, messages, signal, tools) {
            if (signal.aborted) {
                const receipt = buildFailureReceipt(decision, "cancelled", "Model call cancelled before execution");
                logSink.logModelCall(receipt);
                throw buildSafeHarnessError(new Error("Model call cancelled: aborted by signal"), "model-router");
            }
            try {
                process.stderr.write(`[model-router] executeModel: providerId=${decision.providerId}, modelId=${decision.modelId}
`);
                const response = await providerCall(decision, messages, secretResolver, signal, undefined, tools);
                const receipt = buildSuccessReceipt(decision, response);
                logSink.logModelCall(receipt);
                return response;
            }
            catch (error) {
                const safeError = buildSafeHarnessError(error, "model-router");
                const receipt = buildFailureReceipt(decision, safeError.code, safeError.summary.message);
                logSink.logModelCall(receipt);
                throw safeError;
            }
        },
    };
}
const RECEIPT_VERSION = 1;
function buildSuccessReceipt(decision, response) {
    const resultSummary = response.length > 200
        ? response.slice(0, 197) + "..."
        : response;
    return createModelCallReceipt(decision.sessionId, decision.turnId, decision.providerId, decision.modelId, decision.reasoningClass, decision.routingReason, true, resultSummary, RECEIPT_VERSION, decision.overrideSource);
}
function buildFailureReceipt(decision, errorCode, resultSummary) {
    return createModelCallReceipt(decision.sessionId, decision.turnId, decision.providerId, decision.modelId, decision.reasoningClass, decision.routingReason, false, resultSummary, RECEIPT_VERSION, decision.overrideSource, errorCode);
}
//# sourceMappingURL=model-router.js.map