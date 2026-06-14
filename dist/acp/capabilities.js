import { PROTOCOL_VERSION } from "@agentclientprotocol/sdk/dist/schema/index.js";
export const SUPPORTED_PROTOCOL_VERSION = PROTOCOL_VERSION;
export const AGENT_INFO = {
    name: "Bonnie ACP Harness",
    version: "0.2.0",
};
export const AUTH_METHODS = [
    {
        id: "local-v1",
        name: "Local (V1)",
        description: "No authentication required — local development mode",
    },
];
export function buildAgentCapabilities(manifest) {
    return {
        sessionCapabilities: {},
        promptCapabilities: {},
        loadSession: false,
        auth: {
            logout: {},
        },
    };
}
export function buildAuthMethods() {
    return [...AUTH_METHODS];
}
//# sourceMappingURL=capabilities.js.map