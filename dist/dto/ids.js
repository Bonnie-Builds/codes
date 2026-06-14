const RECEIPT_PREFIX = "bonnie:receipt";
export function createReceiptId(sessionId, turnId, entityId) {
    return `${RECEIPT_PREFIX}:${sessionId}:${turnId}:${entityId}`;
}
export function parseReceiptId(receipt) {
    const parts = receipt.split(":");
    if (parts.length !== 5 ||
        parts[0] !== "bonnie" ||
        parts[1] !== "receipt") {
        return null;
    }
    const [, , sessionId, turnId, entityId] = parts;
    if (!sessionId || !turnId || !entityId) {
        return null;
    }
    return { sessionId, turnId, entityId };
}
//# sourceMappingURL=ids.js.map