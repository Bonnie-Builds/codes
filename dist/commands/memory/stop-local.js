#!/usr/bin/env node
import { readFile, unlink } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { homedir } from "node:os";
const PID_FILE = resolve(homedir(), ".bonnie", "memory", "memory.pid");
export async function stopLocalMemory() {
    if (!existsSync(PID_FILE)) {
        process.stderr.write("No local memory server is running (no PID file found).\n");
        process.exit(1);
    }
    let pid;
    try {
        const content = await readFile(PID_FILE, "utf-8");
        pid = parseInt(content.trim(), 10);
        if (isNaN(pid)) {
            process.stderr.write("Invalid PID file. Cleaning up.\n");
            await unlink(PID_FILE);
            process.exit(1);
        }
    }
    catch (err) {
        process.stderr.write(`Error reading PID file: ${err instanceof Error ? err.message : String(err)}\n`);
        process.exit(1);
    }
    try {
        process.kill(pid, "SIGTERM");
    }
    catch (err) {
        process.stderr.write(`Could not signal process ${pid}: ${err instanceof Error ? err.message : String(err)}\n`);
    }
    try {
        await unlink(PID_FILE);
    }
    catch {
    }
    process.stdout.write(`Memory server (PID ${pid}) stopped.\n`);
}
//# sourceMappingURL=stop-local.js.map