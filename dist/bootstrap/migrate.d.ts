interface MigrationReceipt {
    migrated: boolean;
    projectConfigPath: string;
    agentCount: number;
    skillCount: number;
    mcpServerCount: number;
    warnings: string[];
}
export declare function needsMigration(worktreeRoot: string): boolean;
export declare function migrateFromHarness(worktreeRoot: string): Promise<MigrationReceipt>;
export {};
//# sourceMappingURL=migrate.d.ts.map