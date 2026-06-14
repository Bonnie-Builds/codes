import { redactAndSerialize } from "../safe-error/redaction.js";
export function createStderrLogSink() {
    return {
        logToolCall(receipt) {
            writeStderr("tool_call", receipt.loggedAt, receipt);
        },
        logPermission(receipt) {
            writeStderr("permission", receipt.loggedAt, receipt);
        },
        logModelCall(receipt) {
            writeStderr("model_call", receipt.loggedAt, receipt);
        },
        logLifecycle(event) {
            writeStderr("lifecycle", event.timestamp, event);
        },
        logError(error) {
            writeStderr("error", error.timestamp, error);
        },
        logDebug(message, data) {
            writeStderr("debug", new Date().toISOString(), {
                message,
                ...(data ?? {}),
            });
        },
    };
}
function writeStderr(type, timestamp, payload) {
    const entry = { type, timestamp, payload };
    const serialized = redactAndSerialize(entry);
    process.stderr.write(serialized + "\n");
}
//# sourceMappingURL=stderr-log-sink.js.map