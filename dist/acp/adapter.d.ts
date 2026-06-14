import type { InitializeRequest, InitializeResponse, AuthenticateRequest, AuthenticateResponse, NewSessionRequest, NewSessionResponse, PromptRequest, PromptResponse, CancelNotification, SessionNotification, SetSessionModeRequest, SetSessionModeResponse, SetSessionConfigOptionRequest, SetSessionConfigOptionResponse } from "@agentclientprotocol/sdk/dist/schema/types.gen.js";
export interface AcpAdapter {
    handleInitialize(params: InitializeRequest): Promise<InitializeResponse>;
    handleAuthenticate(params: AuthenticateRequest): Promise<AuthenticateResponse>;
    handleNewSession(params: NewSessionRequest): Promise<NewSessionResponse>;
    handlePrompt(params: PromptRequest, sendUpdate: (update: SessionNotification) => Promise<void>): Promise<PromptResponse>;
    handleCancel(params: CancelNotification): Promise<void>;
    handleSetSessionMode(params: SetSessionModeRequest): Promise<SetSessionModeResponse>;
    handleSetSessionConfigOption(params: SetSessionConfigOptionRequest): Promise<SetSessionConfigOptionResponse>;
    handleRequestPermission(sessionId: string, decision: PermissionDecisionParams): Promise<void>;
    shutdown(): Promise<void>;
}
export interface PermissionDecisionParams {
    toolCallId: string;
    outcome: "allowed" | "denied";
}
export interface AcpAdapterOptions {
    worktreeRoot?: string;
}
export declare function createAcpAdapter(options?: AcpAdapterOptions): AcpAdapter;
//# sourceMappingURL=adapter.d.ts.map