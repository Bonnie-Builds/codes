export interface LoginOptions {
    appUrl: string;
    token?: string;
}
export declare function bonnieLogin(options: LoginOptions): Promise<void>;
export declare class LoginError extends Error {
    readonly code: string;
    constructor(code: string, message: string);
}
//# sourceMappingURL=login.d.ts.map