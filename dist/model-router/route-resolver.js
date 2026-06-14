export function resolveModelRoute(request, config, manifest) {
    const decidedAt = new Date().toISOString();
    if (manifest !== undefined) {
        const agent = findAgent(manifest.agents, request.agentId);
        if (agent !== undefined && agent.modelOverride !== undefined) {
            const parsed = parseModelOverride(agent.modelOverride, config);
            return {
                sessionId: request.sessionId,
                turnId: request.turnId,
                providerId: parsed.providerId,
                modelId: parsed.modelId,
                reasoningClass: request.reasoningClass,
                routingReason: "agent_override",
                overrideSource: `agent:${request.agentId}`,
                decidedAt,
            };
        }
    }
    const matchedRule = matchRouteRule(config.routes, request);
    if (matchedRule !== null) {
        return {
            sessionId: request.sessionId,
            turnId: request.turnId,
            providerId: matchedRule.route.providerId,
            modelId: matchedRule.route.modelId,
            reasoningClass: request.reasoningClass,
            routingReason: `manifest_rule:${matchedRule.id}`,
            overrideSource: matchedRule.match.agentId !== undefined
                ? `agent:${matchedRule.match.agentId}`
                : matchedRule.match.skillId !== undefined
                    ? `skill:${matchedRule.match.skillId}`
                    : undefined,
            decidedAt,
        };
    }
    return {
        sessionId: request.sessionId,
        turnId: request.turnId,
        providerId: config.defaults.providerId,
        modelId: config.defaults.modelId,
        reasoningClass: request.reasoningClass,
        routingReason: "manifest_default",
        decidedAt,
    };
}
function findAgent(agents, agentId) {
    for (const agent of agents) {
        if (agent.id === agentId) {
            return agent;
        }
    }
    return undefined;
}
function parseModelOverride(modelOverride, config) {
    const slashIdx = modelOverride.indexOf("/");
    if (slashIdx > 0) {
        const providerId = modelOverride.slice(0, slashIdx);
        const modelId = modelOverride.slice(slashIdx + 1);
        if (providerId.length > 0 && modelId.length > 0) {
            return { providerId, modelId };
        }
    }
    for (const rule of config.routes) {
        if (rule.route.modelId === modelOverride) {
            return {
                providerId: rule.route.providerId,
                modelId: modelOverride,
            };
        }
    }
    return {
        providerId: config.defaults.providerId,
        modelId: modelOverride,
    };
}
function matchRouteRule(rules, request) {
    for (const rule of rules) {
        if (ruleMatchesRequest(rule, request)) {
            return rule;
        }
    }
    return null;
}
function ruleMatchesRequest(rule, request) {
    const m = rule.match;
    if (m.agentId !== undefined && m.agentId !== request.agentId) {
        return false;
    }
    if (m.skillId !== undefined && m.skillId !== request.skillId) {
        return false;
    }
    if (m.reasoningClass !== undefined &&
        m.reasoningClass !== request.reasoningClass) {
        return false;
    }
    return true;
}
//# sourceMappingURL=route-resolver.js.map