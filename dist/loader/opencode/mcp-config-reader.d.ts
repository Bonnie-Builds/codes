import type { McpServerSpec } from "../../dto/index.js";
export interface MCPConfigReaderResult {
    servers: McpServerSpec[];
    sourcePath: string;
}
export declare function readMcpConfigs(params: {
    worktreeRoot: string;
    adapterVersion: string;
}): MCPConfigReaderResult;
//# sourceMappingURL=mcp-config-reader.d.ts.map