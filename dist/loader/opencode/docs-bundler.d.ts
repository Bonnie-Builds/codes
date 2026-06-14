export interface BundledDoc {
    relativePath: string;
    content: string;
}
export interface DocsBundle {
    agentDocs: Map<string, BundledDoc[]>;
    skillDocs: Map<string, BundledDoc[]>;
    orphanDocs: BundledDoc[];
}
export declare function bundleDocs(params: {
    docsRoot: string;
    knownAgentIds: Set<string>;
    knownSkillIds: Set<string>;
}): DocsBundle;
//# sourceMappingURL=docs-bundler.d.ts.map