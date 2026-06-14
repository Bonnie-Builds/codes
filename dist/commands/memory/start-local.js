#!/usr/bin/env node
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { spawn } from "node:child_process";
import { writeFile, readFile, mkdir, unlink } from "node:fs/promises";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const BONNIE_DIR = resolve(homedir(), ".bonnie");
const MEMORY_DIR = resolve(BONNIE_DIR, "memory");
const PID_FILE = resolve(MEMORY_DIR, "memory.pid");
const DEFAULT_PORT = 7391;
const AUTH_MODE_LABELS = {
    loopback: "loopback (localhost requests allowed without token)",
    "static-token": "static token (Authorization: Bearer <token>)",
    none: "none (all requests allowed — development only)",
};
export async function startLocalMemory(options = {}) {
    const port = options.port ?? DEFAULT_PORT;
    const authStrategy = options.authStrategy ?? "loopback";
    const staticToken = options.staticToken;
    await mkdir(MEMORY_DIR, { recursive: true });
    const existingPid = await checkExistingProcess();
    if (existingPid !== null) {
        process.stderr.write(`Memory server already running (PID ${existingPid}) on http://localhost:${port}\n`);
        process.exit(1);
    }
    const packageRoot = resolve(__dirname, "../../..");
    const distEntry = resolve(packageRoot, "../bonnie-memory-endpoint/dist/app.js");
    const srcEntry = resolve(packageRoot, "../bonnie-memory-endpoint/src/app.ts");
    const useSource = !existsSync(distEntry);
    const entrypoint = useSource ? srcEntry : distEntry;
    if (!existsSync(entrypoint)) {
        process.stderr.write(`Error: Memory endpoint not found at ${entrypoint}\n` +
            `Build the memory endpoint first: pnpm --dir packages/bonnie-memory-endpoint build\n`);
        process.exit(1);
    }
    const env = {
        ...process.env,
        PORT: String(port),
        MEMORY_SERVICE_MODE: "self_hosted",
        MEMORY_AUTH_STRATEGY: authStrategy,
        MEMORY_STATIC_TOKEN: staticToken,
        MEMORY_ARTIFACT_DIR: MEMORY_DIR,
    };
    const args = useSource
        ? ["--import", "tsx", entrypoint]
        : [entrypoint];
    const child = spawn(process.execPath, args, {
        env: env,
        stdio: "inherit",
        detached: false,
    });
    if (child.pid !== undefined) {
        await writeFile(PID_FILE, String(child.pid), "utf-8");
    }
    function onSignal(signal) {
        if (child.pid !== undefined) {
            try {
                process.kill(child.pid, signal);
            }
            catch {
            }
        }
    }
    process.on("SIGINT", onSignal);
    process.on("SIGTERM", onSignal);
    child.on("exit", () => {
        process.off("SIGINT", onSignal);
        process.off("SIGTERM", onSignal);
        if (existsSync(PID_FILE)) {
            void unlink(PID_FILE).catch(() => {
            });
        }
        process.exit(0);
    });
    const authLabel = AUTH_MODE_LABELS[authStrategy] ?? `${authStrategy} (custom)`;
    process.stdout.write(`Bonnie Memory Service (self-hosted)
  Local URL:  http://localhost:${port}
  Auth mode:  ${authLabel}
  Artifacts:  ${MEMORY_DIR}

`);
    process.stdout.write("  Free self-hosted edition. Upgrade at https://bonniebuilds.com/upgrade\n" +
        "  for cloud memory, team features, billing, and hosted indexing.\n\n");
}
async function checkExistingProcess() {
    if (!existsSync(PID_FILE))
        return null;
    try {
        const content = await readFile(PID_FILE, "utf-8");
        const pid = parseInt(content.trim(), 10);
        if (isNaN(pid))
            return null;
        process.kill(pid, 0);
        return pid;
    }
    catch {
        try {
            await unlink(PID_FILE);
        }
        catch {
        }
        return null;
    }
}
//# sourceMappingURL=start-local.js.map