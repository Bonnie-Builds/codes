import type { ToolRouter } from "../session/tool-router-stub.js";
import type { PermissionGate } from "../session/permission-gate-stub.js";
import type { LogSink } from "../observability/log-sink.js";
import type { ToolDescriptor, McpServerSpec } from "../dto/index.js";
import type { CommandRunner } from "./command-runner.js";
import type { McpAdapter } from "./mcp-adapter.js";
import type { HookRegistry } from "../agent-loop/hook-registry.js";
import type { SubagentRuntime } from "../agent-loop/subagent-runtime.js";
export declare const DELEGATION_TOOL_ID = "bonnie:delegate_task";
export interface ToolRouterConfig {
    logSink: LogSink;
    permissionGate: PermissionGate;
    toolDescriptors: ToolDescriptor[];
    mcpServers: McpServerSpec[];
    commandRunner: CommandRunner;
    mcpAdapter: McpAdapter;
    sessionRoot: string;
    hookRegistry?: HookRegistry;
    getSubagentRuntime?: () => SubagentRuntime | null;
}
export declare function createToolRouter(config: ToolRouterConfig): ToolRouter;
export declare function hasProjectMemPalace(sessionRoot: string): boolean;
//# sourceMappingURL=tool-router.d.ts.map