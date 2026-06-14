export interface ReceiptId {
    sessionId: string;
    turnId: string;
    entityId: string;
}
export declare function createReceiptId(sessionId: string, turnId: string, entityId: string): string;
export declare function parseReceiptId(receipt: string): ReceiptId | null;
//# sourceMappingURL=ids.d.ts.map