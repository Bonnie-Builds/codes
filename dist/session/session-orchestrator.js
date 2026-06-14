import { randomUUID } from "node:crypto";
import { loadManifest } from "../loader/index.js";
import { createLogSink } from "../observability/log-sink.js";
import { buildSafeHarnessError } from "../safe-error/error-mapping.js";
import { stripContextMarkers } from "../safe-error/context-markers.js";
import { registerSession, deregisterSession } from "./session-registry.js";
import { assembleInternalContext } from "./context-assembly.js";
import { createTurnController, } from "./turn-controller.js";
import { createToolRouterStub } from "./tool-router-stub.js";
import { createModelRouterStub } from "./model-router-stub.js";
import { createPermissionGateStub } from "./permission-gate-stub.js";
export async function createSessionOrchestrator(request, config, options) {
    const sessionId = options?.sessionId ?? `bonnie-session-${randomUUID()}`;
    const manifest = await loadManifest(request.worktreeRoot);
    const defaultAgentId = manifest.agents[0]?.id ?? "default-agent";
    const defaultModelId = "default-model";
    const logSink = options?.logSink ?? createLogSink();
    const toolRouter = options?.toolRouter ?? createToolRouterStub();
    const modelRouter = options?.modelRouter ?? createModelRouterStub();
    const permissionGate = options?.permissionGate ?? createPermissionGateStub();
    const turnController = createTurnController(sessionId, defaultAgentId, defaultModelId, logSink, toolRouter, modelRouter, permissionGate);
    const sessionRecord = {
        sessionId,
        worktreeRoot: request.worktreeRoot,
        agentId: defaultAgentId,
        manifestChecksum: manifest.checksum,
        clientCapabilities: request.clientCapabilities ?? {},
        activeTurnId: null,
        createdAt: new Date().toISOString(),
        version: 1,
    };
    const lifecycleEvent = {
        event: "session_created",
        sessionId,
        timestamp: sessionRecord.createdAt,
        details: {
            worktreeRoot: request.worktreeRoot,
            manifestChecksum: manifest.checksum,
            agentCount: String(manifest.agents.length),
            skillCount: String(manifest.skills.length),
        },
    };
    logSink.logLifecycle(lifecycleEvent);
    const orchestrator = buildOrchestrator(sessionRecord, manifest, logSink, turnController);
    registerSession(request.worktreeRoot, orchestrator);
    return orchestrator;
}
function buildOrchestrator(session, manifest, logSink, turnController) {
    let destroyed = false;
    function ensureNotDestroyed() {
        if (destroyed) {
            throw new Error(`Session '${session.sessionId}' has been destroyed and is no longer usable.`);
        }
    }
    function getSessionMetadata() {
        ensureNotDestroyed();
        return {
            sessionId: session.sessionId,
            worktreeRoot: session.worktreeRoot,
            manifestChecksum: session.manifestChecksum,
            createdAt: session.createdAt,
            clientCapabilities: { ...session.clientCapabilities },
            agentCount: manifest.agents.length,
            skillCount: manifest.skills.length,
            commandCount: manifest.commands.length,
            activeTurnId: session.activeTurnId,
            defaultAgentId: session.agentId,
            defaultModelId: "default-model",
        };
    }
    function assembleTurnContext(agentId, modelId) {
        ensureNotDestroyed();
        return assembleInternalContext(manifest, session.worktreeRoot, agentId ?? session.agentId, modelId ?? "default-model");
    }
    function startTurn(request) {
        ensureNotDestroyed();
        const context = assembleTurnContext(request.agentId ?? session.agentId, request.modelId ?? "default-model");
        const turn = turnController.startTurn(request, context);
        session.activeTurnId = turn.turnId;
        return turn;
    }
    function cancelTurn(reason) {
        ensureNotDestroyed();
        turnController.cancelTurn(reason);
        session.activeTurnId = null;
    }
    function completeTurn(stopReason) {
        ensureNotDestroyed();
        turnController.completeTurn(stopReason);
        session.activeTurnId = null;
    }
    function errorTurn(error) {
        ensureNotDestroyed();
        turnController.errorTurn(error);
        session.activeTurnId = null;
    }
    function buildAcpUpdate(kind, summary, data) {
        ensureNotDestroyed();
        const safeData = data !== undefined
            ? stripContextMarkers(data)
            : undefined;
        return {
            sessionId: session.sessionId,
            kind,
            summary,
            data: safeData,
            timestamp: new Date().toISOString(),
        };
    }
    function destroy() {
        if (destroyed) {
            return;
        }
        destroyed = true;
        if (turnController.getActiveTurn() !== null) {
            turnController.cancelTurn("Session destroyed");
        }
        deregisterSession(session.worktreeRoot);
        const destroyEvent = {
            event: "session_destroyed",
            sessionId: session.sessionId,
            timestamp: new Date().toISOString(),
            details: {
                worktreeRoot: session.worktreeRoot,
                manifestChecksum: session.manifestChecksum,
            },
        };
        logSink.logLifecycle(destroyEvent);
    }
    return {
        session,
        manifest,
        logSink,
        turnController,
        getSessionMetadata,
        assembleTurnContext,
        startTurn,
        cancelTurn,
        completeTurn,
        errorTurn,
        buildAcpUpdate,
        destroy,
    };
}
//# sourceMappingURL=session-orchestrator.js.map