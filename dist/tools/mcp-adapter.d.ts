import type { McpServerSpec, CommandToolResult } from "../dto/index.js";
export interface McpAdapter {
    executeToolCall(toolName: string, toolArgs: Record<string, string>, server: McpServerSpec, sessionRoot: string, signal: AbortSignal): Promise<CommandToolResult>;
}
export declare function createMcpAdapter(): McpAdapter;
//# sourceMappingURL=mcp-adapter.d.ts.map