import { memoryQueryTool } from "./memory-tools.js";
import { memoryExplainTool } from "./memory-tools.js";
import { memoryIndexStatusTool } from "./memory-tools.js";
import { memoryHealthTool } from "./memory-tools.js";
export const memoryToolDefinitions = [
    memoryQueryTool,
    memoryExplainTool,
    memoryIndexStatusTool,
    memoryHealthTool,
];
export function registerMemoryTools(toolDescriptors) {
    return [...toolDescriptors, ...memoryToolDefinitions];
}
//# sourceMappingURL=memory-tools-index.js.map