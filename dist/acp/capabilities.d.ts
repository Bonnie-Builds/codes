import type { AgentCapabilities, AuthMethod, Implementation } from "@agentclientprotocol/sdk/dist/schema/types.gen.js";
import type { BonnieHarnessManifest } from "../dto/manifest.js";
export declare const SUPPORTED_PROTOCOL_VERSION = 1;
export declare const AGENT_INFO: Implementation;
export declare const AUTH_METHODS: readonly AuthMethod[];
export declare function buildAgentCapabilities(manifest: BonnieHarnessManifest): AgentCapabilities;
export declare function buildAuthMethods(): AuthMethod[];
//# sourceMappingURL=capabilities.d.ts.map