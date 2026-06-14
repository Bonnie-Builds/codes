import { createInterface } from "node:readline";
import { saveMemoryEndpointConfig, saveToken } from "./token-store.js";
import { normalizeMemoryEndpointUrl, PRODUCTION_MEMORY_ENDPOINT } from "../config/memory-endpoint.js";
export async function bonnieLogin(options) {
    const appUrl = options.appUrl;
    const loginUrl = `${appUrl}/cli-login`;
    if (options.token !== undefined && options.token.length > 0) {
        await verifyToken(options.token.trim(), appUrl);
        await saveToken(options.token.trim());
        await refreshMemoryEndpointFromLogin(appUrl);
        printSuccess();
        printGitHubHandoff();
        return;
    }
    process.stderr.write(`\nTo log in to Bonnie Codes:\n`);
    process.stderr.write(`  1. Open ${loginUrl} in your browser\n`);
    process.stderr.write(`  2. Create an account or sign in\n`);
    process.stderr.write(`  3. Copy your CLI auth token\n`);
    process.stderr.write(`  4. Paste it here:\n\n`);
    await openBrowser(loginUrl);
    const token = await promptToken();
    if (token.trim().length === 0) {
        throw new LoginError("auth_failed", "No token provided.");
    }
    await verifyToken(token.trim(), appUrl);
    await saveToken(token.trim());
    await refreshMemoryEndpointFromLogin(appUrl);
    printSuccess();
    printGitHubHandoff();
}
function printSuccess() {
    process.stderr.write(`\n✓ Login successful. Token saved to ~/.bonnie/config.json\n`);
}
function printGitHubHandoff() {
    process.stderr.write(`\nGitHub App: Install the Bonnie Codes GitHub App on your repositories:\n`);
    process.stderr.write(`  https://github.com/apps/bonnie-codes/installations/new\n`);
}
async function refreshMemoryEndpointFromLogin(appUrl) {
    const envEndpoint = normalizeMemoryEndpointUrl(process.env["BONNIE_MEMORY_ENDPOINT"] ?? "");
    if (envEndpoint !== null) {
        await saveMemoryEndpointConfig({ endpointUrl: envEndpoint, mode: "cloud" });
        process.stderr.write("✓ Memory endpoint refreshed from BONNIE_MEMORY_ENDPOINT.\n");
        return;
    }
    if (isProductionAppUrl(appUrl)) {
        await saveMemoryEndpointConfig({ endpointUrl: PRODUCTION_MEMORY_ENDPOINT, mode: "cloud" });
        process.stderr.write("✓ Production memory endpoint saved to ~/.bonnie/config.json\n");
        return;
    }
    process.stderr.write("Memory endpoint not derived from this login URL. Configure it with `bonnie memory configure --endpoint <url>` before using Bonnie memory tools.\n");
}
function isProductionAppUrl(appUrl) {
    try {
        const parsed = new URL(appUrl);
        return parsed.hostname === "app.bonniebuilds.com";
    }
    catch {
        return false;
    }
}
function promptToken() {
    return new Promise((resolve) => {
        const rl = createInterface({ input: process.stdin, output: process.stderr });
        rl.question("Token: ", (answer) => {
            rl.close();
            resolve(answer);
        });
    });
}
async function openBrowser(url) {
    const { exec } = await import("node:child_process");
    const cmd = process.platform === "darwin" ? `open "${url}"`
        : process.platform === "win32" ? `start "" "${url}"`
            : `xdg-open "${url}"`;
    return new Promise((resolve) => {
        exec(cmd, () => resolve());
    });
}
function resolveApiUrl(appUrl) {
    const configured = process.env["BONNIE_CODES_API_URL"]?.trim();
    if (configured !== undefined && configured.length > 0) {
        return configured.replace(/\/+$/, "");
    }
    try {
        const parsed = new URL(appUrl);
        if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
            return "http://127.0.0.1:3211";
        }
    }
    catch {
    }
    return appUrl.replace(/\/+$/, "");
}
async function verifyToken(token, appUrl) {
    if (!token.startsWith("bon_")) {
        throw new LoginError("auth_failed", "Token must start with bon_.");
    }
    const apiUrl = resolveApiUrl(appUrl);
    const response = await fetch(`${apiUrl}/auth/verify`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
        },
    });
    if (!response.ok) {
        throw new LoginError("auth_failed", "Bonnie rejected this CLI token. Create a fresh token at /cli-login and try again.");
    }
}
export class LoginError extends Error {
    code;
    constructor(code, message) {
        super(message);
        this.code = code;
        this.name = "LoginError";
    }
}
//# sourceMappingURL=login.js.map