import type { SessionNotification } from "@agentclientprotocol/sdk";
export interface AcpStdioTransport {
    start(): Promise<void>;
    sendSessionUpdate(update: SessionNotification): Promise<void>;
    shutdown(): Promise<void>;
}
export interface AcpStdioTransportOptions {
    worktreeRoot?: string;
}
export declare function createAcpStdioTransport(options?: AcpStdioTransportOptions): AcpStdioTransport;
//# sourceMappingURL=transport.d.ts.map