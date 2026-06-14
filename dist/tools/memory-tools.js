export const memoryQueryTool = {
    id: "memory:query",
    name: "Memory Query",
    description: "Search the Bonnie Codes cloud project memory index for a linked/indexed repo. Use this before local file exploration for project explanation, architecture, planning, and debugging questions. If the repo is not linked or indexed, tell the user to run `bonnie repo connect` and `bonnie index`.",
    permissionClass: "network",
    requiresPermission: true,
    inputSchema: {
        repoId: "string (required) — Repository ID to query against",
        query: "string (required) — Natural language search query",
    },
    optionalInputSchema: {
        branch: "string — Branch name for scoped search",
        maxCitations: "string — Maximum number of citations to return (1-20, default 5)",
    },
};
export const memoryExplainTool = {
    id: "memory:explain",
    name: "Memory Explain",
    description: "Get an explanatory summary from the Bonnie Codes cloud project memory index for a linked/indexed repo. Use this first for requests like 'tell me about this project'. If memory reports the repo is missing, unlinked, or unindexed, provide the Bonnie Codes setup/link/index commands instead of suggesting offline memory setup or plain file reads.",
    permissionClass: "network",
    requiresPermission: true,
    inputSchema: {
        repoId: "string (required) — Repository ID",
        query: "string (required) — Question or topic to explain",
    },
    optionalInputSchema: {
        branch: "string — Branch name for scoped explanation",
    },
};
export const memoryIndexStatusTool = {
    id: "memory:indexStatus",
    name: "Memory Index Status",
    description: "Check the Bonnie Codes cloud memory index status for a linked repo. Returns the current state (pending, cloning, indexing, completed, failed, cancelled) and progress if available.",
    permissionClass: "read-only",
    requiresPermission: false,
    inputSchema: {
        repoId: "string (required) — Repository ID",
    },
    optionalInputSchema: {
        jobId: "string — Index job ID to check (returns latest if omitted)",
    },
};
export const memoryHealthTool = {
    id: "memory:health",
    name: "Memory Health",
    description: "Check the health status of the Bonnie Codes memory endpoint. Cloud memory is the default project-understanding path.",
    permissionClass: "read-only",
    requiresPermission: false,
    inputSchema: {},
    optionalInputSchema: {},
};
//# sourceMappingURL=memory-tools.js.map