export interface ParsedFrontmatter {
    frontmatter: Record<string, string>;
    body: string;
}
export declare function parseFrontmatter(content: string): ParsedFrontmatter | null;
//# sourceMappingURL=frontmatter-parser.d.ts.map