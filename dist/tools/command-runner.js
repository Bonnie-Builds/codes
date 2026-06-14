import { spawn } from "node:child_process";
import { resolve, relative } from "node:path";
import { existsSync } from "node:fs";
import { buildSafeHarnessError } from "../safe-error/error-mapping.js";
const DEFAULT_BUDGET_MS = 30_000;
const DEFAULT_OUTPUT_CAP = 1_048_576;
export function isPathWithinRoot(candidate, sessionRoot) {
    if (candidate.startsWith("-") || candidate.startsWith("--")) {
        return true;
    }
    if (candidate.length === 0) {
        return true;
    }
    try {
        const resolved = resolve(sessionRoot, candidate);
        const rel = relative(sessionRoot, resolved);
        if (rel.startsWith("..")) {
            return false;
        }
        if (resolved.startsWith(sessionRoot)) {
            return true;
        }
        if (candidate.startsWith("/")) {
            return false;
        }
        return true;
    }
    catch {
        return false;
    }
}
export function createCommandRunner(options) {
    const { sessionRoot, budgetMs = DEFAULT_BUDGET_MS, outputCap = DEFAULT_OUTPUT_CAP, enforceWorktreeScope = true, } = options;
    return {
        async execute(request, signal) {
            if (signal.aborted) {
                return buildResult(false, "", undefined, null, "cancelled");
            }
            if (enforceWorktreeScope) {
                for (const arg of request.args) {
                    if (!isPathWithinRoot(arg, sessionRoot)) {
                        return buildResult(false, "", `Path outside session root: ${arg}`, null, "permission_denied");
                    }
                }
            }
            const command = request.commandName;
            let childProcess = null;
            try {
                childProcess = spawn(command, request.args, {
                    cwd: sessionRoot,
                    stdio: ["ignore", "pipe", "pipe"],
                    env: process.env,
                });
            }
            catch (spawnError) {
                const message = spawnError instanceof Error
                    ? spawnError.message
                    : "Failed to spawn command";
                return buildResult(false, "", message, null, "configuration_missing");
            }
            let stdout = "";
            let stderr = "";
            let totalOutput = 0;
            let killed = false;
            let budgetTimer = null;
            const budgetPromise = new Promise((resolveBudget) => {
                budgetTimer = setTimeout(() => {
                    resolveBudget("budget_exceeded");
                }, budgetMs);
            });
            const onAbort = () => {
                if (childProcess && !killed) {
                    killed = true;
                    childProcess.kill("SIGTERM");
                    setTimeout(() => {
                        if (childProcess && !childProcess.killed) {
                            childProcess.kill("SIGKILL");
                        }
                    }, 3000);
                }
            };
            signal.addEventListener("abort", onAbort, { once: true });
            const closePromise = new Promise((resolveClose, rejectClose) => {
                if (!childProcess || !childProcess.stdout || !childProcess.stderr) {
                    rejectClose(new Error("Failed to capture subprocess stdio"));
                    return;
                }
                childProcess.stdout.on("data", (chunk) => {
                    if (killed)
                        return;
                    const str = chunk.toString("utf-8");
                    if (totalOutput + str.length > outputCap) {
                        const remaining = outputCap - totalOutput;
                        stdout += str.slice(0, Math.max(0, remaining));
                        stdout += "\n[OUTPUT TRUNCATED]";
                        totalOutput = outputCap;
                        if (childProcess && !killed) {
                            killed = true;
                            childProcess.kill("SIGTERM");
                        }
                    }
                    else {
                        stdout += str;
                        totalOutput += str.length;
                    }
                });
                childProcess.stderr.on("data", (chunk) => {
                    if (killed)
                        return;
                    const str = chunk.toString("utf-8");
                    if (totalOutput + str.length > outputCap) {
                        const remaining = outputCap - totalOutput;
                        stderr += str.slice(0, Math.max(0, remaining));
                        totalOutput = outputCap;
                    }
                    else {
                        stderr += str;
                        totalOutput += str.length;
                    }
                });
                childProcess.on("close", (code) => {
                    resolveClose({ code });
                });
                childProcess.on("error", (err) => {
                    rejectClose(err);
                });
            });
            try {
                const result = await Promise.race([
                    closePromise.then((close) => ({ kind: "close", ...close })),
                    budgetPromise.then((budget) => ({
                        kind: "budget",
                        status: budget,
                    })),
                ]);
                signal.removeEventListener("abort", onAbort);
                if (budgetTimer !== null) {
                    clearTimeout(budgetTimer);
                }
                if (result.kind === "budget") {
                    if (childProcess && !killed) {
                        killed = true;
                        childProcess.kill("SIGTERM");
                        setTimeout(() => {
                            if (childProcess && !childProcess.killed) {
                                childProcess.kill("SIGKILL");
                            }
                        }, 3000);
                    }
                    return buildResult(false, stdout, stderr || undefined, null, "cancelled");
                }
                const exitCode = result.code;
                if (killed) {
                    return buildResult(false, stdout, stderr || undefined, exitCode, "cancelled");
                }
                return buildResult(exitCode === 0, stdout, stderr || undefined, exitCode, exitCode === 0 ? undefined : "tool_failed");
            }
            catch (error) {
                signal.removeEventListener("abort", onAbort);
                if (budgetTimer !== null) {
                    clearTimeout(budgetTimer);
                }
                if (childProcess && !killed) {
                    childProcess.kill("SIGTERM");
                }
                const safeError = buildSafeHarnessError(error, "command-runner");
                return buildResult(false, stdout || safeError.summary.message, stderr || undefined, null, safeError.code);
            }
        },
    };
}
function buildResult(success, output, stderr, exitCode, errorCode) {
    const finalOutput = output.length > 0
        ? output
        : (stderr ?? "");
    return {
        success,
        output: finalOutput,
        stderr,
        exitCode,
        errorCode,
        completedAt: new Date().toISOString(),
    };
}
//# sourceMappingURL=command-runner.js.map