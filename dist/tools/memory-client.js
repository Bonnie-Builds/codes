import { loadMemoryConfig, loadToken } from "../auth/token-store.js";
import { normalizeMemoryEndpointUrl } from "../config/memory-endpoint.js";
import { buildMemoryErrorEnvelope, memoryErrorEnvelopeSchema, memoryIndexAcceptedSchema, } from "../dto/index.js";
const ENV_ENDPOINT_OVERRIDE = "BONNIE_MEMORY_ENDPOINT";
export class MemoryClient {
    explicitEndpointUrl;
    token;
    constructor(config = {}) {
        this.explicitEndpointUrl = config.endpointUrl;
        this.token = config.token ?? null;
    }
    async query(params) {
        const body = {
            repoId: params.repoId,
            query: params.query,
            branch: params.branch,
            maxResults: 10,
            maxCitations: params.maxCitations ?? 5,
        };
        return this.post("/v1/query", body);
    }
    async explain(params) {
        const body = {
            repoId: params.repoId,
            query: params.query,
            branch: params.branch,
        };
        return this.post("/v1/explain", body);
    }
    async indexStatus(jobId) {
        return this.get(`/v1/index-jobs/${encodeURIComponent(jobId)}`);
    }
    async index(params) {
        const body = {
            repoId: params.repoId,
            branch: params.branch,
            ref: params.ref,
            scopes: params.scopes,
            force: params.force,
            localPath: params.localPath,
        };
        const response = await this.post("/v1/index", body);
        return validateIndexAcceptedResponse(response);
    }
    async health() {
        return this.get("/v1/health", { requiresAuth: false });
    }
    async get(path, options = {}) {
        return this.request("GET", path, undefined, options);
    }
    async post(path, body) {
        return this.request("POST", path, body, { requiresAuth: true });
    }
    async request(method, path, body, options = {}) {
        const endpoint = await this.resolveEndpoint();
        if (!endpoint.ok) {
            return endpoint.error;
        }
        let headers = {
            "Content-Type": "application/json",
        };
        if (options.requiresAuth !== false) {
            try {
                headers = await this.getAuthHeaders();
            }
            catch {
                return buildMemoryErrorEnvelope("ERR_MEMORY_TOKEN_INVALID", "No authentication token is available for Bonnie cloud memory. Run `bonnie login` first, then retry.", { retryable: false });
            }
        }
        const url = `${endpoint.endpointUrl}${path}`;
        try {
            const fetchInit = {
                method,
                headers,
            };
            if (body !== undefined) {
                fetchInit.body = JSON.stringify(body);
            }
            const response = await fetch(url, fetchInit);
            if (!response.ok) {
                return this.handleHttpError(response, method, path);
            }
            const data = await response.json();
            return data;
        }
        catch (error) {
            return this.handleNetworkError(error, method, path);
        }
    }
    async getAuthHeaders() {
        const token = this.token ?? (await loadToken());
        if (token === null || token.trim().length === 0) {
            throw new Error("No auth token available");
        }
        return {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
        };
    }
    async resolveEndpoint() {
        const persistedMemory = await loadMemoryConfig();
        return resolveMemoryEndpointUrl({
            explicitEndpointUrl: this.explicitEndpointUrl,
            envEndpointUrl: process.env[ENV_ENDPOINT_OVERRIDE],
            persistedMemory,
        });
    }
    async handleHttpError(response, method, path) {
        const correlationId = response.headers.get("x-request-id") ?? undefined;
        try {
            await response.text();
        }
        catch {
        }
        if (response.status === 401) {
            return {
                code: "ERR_MEMORY_TOKEN_INVALID",
                message: "Authentication token is invalid or expired. Run `bonnie login` to refresh, then retry the memory request.",
                correlationId,
                retryable: true,
            };
        }
        if (response.status === 429) {
            return {
                code: "ERR_MEMORY_QUOTA_EXCEEDED",
                message: "Memory API rate limit exceeded. Please wait before retrying.",
                correlationId,
                retryable: true,
            };
        }
        if (response.status >= 500) {
            return {
                code: "ERR_MEMORY_UNAVAILABLE",
                message: "Bonnie cloud memory is temporarily unavailable. Check the memory service status or endpoint configuration, then retry. If this repo is not connected yet, run `bonnie login`, `bonnie repo connect`, and `bonnie index` from the repository.",
                correlationId,
                retryable: true,
            };
        }
        if (response.status === 404 && path.startsWith("/v1/index-jobs/")) {
            return {
                code: "ERR_MEMORY_ARTIFACT_NOT_FOUND",
                message: "Index job not found. The job ID may be invalid or expired. To create or refresh this repo's cloud memory, run `bonnie login`, `bonnie repo connect`, and `bonnie index` from the repository.",
                correlationId,
                retryable: false,
            };
        }
        if (response.status === 404 && (path === "/v1/query" || path === "/v1/explain")) {
            return {
                code: "ERR_MEMORY_ARTIFACT_NOT_FOUND",
                message: "Bonnie cloud memory is not available for this repo yet. Run `bonnie login`, then `bonnie repo connect` to link the GitHub repo, then run `bonnie index` after the app installation is active.",
                correlationId,
                retryable: false,
            };
        }
        return {
            code: "ERR_MEMORY_INVALID_REQUEST",
            message: "The memory API request was invalid. Check your repo and branch arguments, then try again.",
            correlationId,
            retryable: false,
        };
    }
    handleNetworkError(error, method, path) {
        const message = error instanceof Error ? error.message : "Unknown network error";
        const isConnectionError = message.includes("fetch") ||
            message.includes("network") ||
            message.includes("connect") ||
            message.includes("ECONNREFUSED") ||
            message.includes("ENOTFOUND");
        return {
            code: isConnectionError ? "ERR_MEMORY_UNAVAILABLE" : "ERR_MEMORY_INTERNAL",
            message: isConnectionError
                ? "Could not connect to Bonnie cloud memory. Check your network connection and Bonnie memory endpoint configuration, then retry. If this repo is not connected yet, run `bonnie login`, `bonnie repo connect`, and `bonnie index` from the repository."
                : "An internal error occurred while contacting the memory service.",
            retryable: isConnectionError,
        };
    }
}
function validateIndexAcceptedResponse(response) {
    const errorEnvelope = memoryErrorEnvelopeSchema.safeParse(response);
    if (errorEnvelope.success) {
        return errorEnvelope.data;
    }
    const accepted = memoryIndexAcceptedSchema.safeParse(response);
    if (accepted.success) {
        return accepted.data;
    }
    return buildMemoryErrorEnvelope("ERR_MEMORY_INTERNAL", "Memory service returned an invalid index acceptance response. Please try again later.", { retryable: true });
}
export function resolveMemoryEndpointUrl(input) {
    const env = validateEndpointCandidate(input.envEndpointUrl);
    if (env.kind === "valid") {
        return { ok: true, endpointUrl: env.endpointUrl, source: "env" };
    }
    if (env.kind === "invalid") {
        return missingEndpointError("BONNIE_MEMORY_ENDPOINT is set but is not a valid http(s) URL. Run `bonnie memory configure --endpoint <url>` or fix BONNIE_MEMORY_ENDPOINT.");
    }
    const explicit = validateEndpointCandidate(input.explicitEndpointUrl);
    if (explicit.kind === "valid") {
        return { ok: true, endpointUrl: explicit.endpointUrl, source: "explicit" };
    }
    if (explicit.kind === "invalid") {
        return missingEndpointError("The memory endpoint URL passed to MemoryClient is invalid.");
    }
    const config = validateEndpointCandidate(input.persistedMemory?.endpointUrl);
    if (config.kind === "valid") {
        return { ok: true, endpointUrl: config.endpointUrl, source: "config" };
    }
    if (config.kind === "invalid") {
        return missingEndpointError("The persisted Bonnie memory endpoint is invalid. Run `bonnie memory configure --endpoint <url>` to refresh ~/.bonnie/config.json.");
    }
    return missingEndpointError("No Bonnie memory endpoint is configured. Run `bonnie memory configure --endpoint <url>` with your Bonnie memory endpoint, then retry. For production Bonnie Codes, use `bonnie memory configure --endpoint https://memory.bonniebuilds.com --mode cloud` once your account is allowed to use the hosted memory service.");
}
function validateEndpointCandidate(value) {
    if (value === undefined || value.trim().length === 0) {
        return { kind: "missing" };
    }
    const normalized = normalizeMemoryEndpointUrl(value);
    if (normalized === null) {
        return { kind: "invalid" };
    }
    return { kind: "valid", endpointUrl: normalized };
}
function missingEndpointError(message) {
    return {
        ok: false,
        error: buildMemoryErrorEnvelope("ERR_MEMORY_CONFIG_MISSING", message, {
            retryable: false,
        }),
    };
}
//# sourceMappingURL=memory-client.js.map