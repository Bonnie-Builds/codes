import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { resolveProjectMemoryMode } from "../../config/project-memory-mode.js";
import { bonnieProjectConfigSchema } from "../../dto/index.js";
import { MemoryClient } from "../../tools/memory-client.js";
export async function runMemoryIndexCommand(options) {
    const repoId = await resolveRepoId(options);
    if (repoId === null) {
        process.stderr.write("Cannot start indexing: no repo context is configured. " +
            "Run `bonnie init` in the repo, install/connect the Bonnie Codes GitHub App with `bonnie repo connect`, " +
            "or pass `--repo <repo-id>` once the control plane has issued a repo id.\n");
        process.exit(1);
    }
    const client = new MemoryClient();
    const effectiveMode = resolveProjectMemoryMode(options.worktreeRoot);
    const result = await client.index({
        repoId,
        branch: options.branch,
        ref: options.ref,
        scopes: options.scopes.length > 0 ? options.scopes : undefined,
        force: options.force,
        localPath: effectiveMode === "self_hosted" || effectiveMode === "local"
            ? options.worktreeRoot
            : undefined,
    });
    if ("code" in result) {
        process.stderr.write(`Indexing was not accepted: ${result.message}\n`);
        if (result.correlationId !== undefined) {
            process.stderr.write(`Support reference: ${result.correlationId}\n`);
        }
        process.exit(1);
    }
    process.stdout.write(`Index job accepted: ${result.jobId}\n` +
        `Repo: ${result.repoId}\n` +
        `Accepted at: ${result.acceptedAt}\n`);
}
async function resolveRepoId(options) {
    if (options.repoId !== undefined && options.repoId.trim().length > 0) {
        return options.repoId.trim();
    }
    const projectPath = join(options.worktreeRoot, ".bonnie", "project.json");
    try {
        const raw = await readFile(projectPath, "utf-8");
        const parsed = bonnieProjectConfigSchema.safeParse(JSON.parse(raw));
        if (!parsed.success) {
            return null;
        }
        if (parsed.data.projectId.trim().length === 0) {
            return null;
        }
        return parsed.data.projectId;
    }
    catch {
        return null;
    }
}
//# sourceMappingURL=index.js.map