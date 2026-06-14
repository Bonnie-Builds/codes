export function createChildRunRegistry() {
    const records = new Map();
    let sequence = 0;
    function registerChildRun(input) {
        sequence += 1;
        const abortController = new AbortController();
        const childRunId = `${input.parentTurnId}:child:${String(sequence)}`;
        const record = {
            childRunId,
            parentTurnId: input.parentTurnId,
            targetAgentId: input.targetAgentId,
            abortController,
            startedAt: new Date().toISOString(),
        };
        const abortChild = () => {
            if (!abortController.signal.aborted) {
                abortController.abort();
            }
        };
        input.parentSignal.addEventListener("abort", abortChild, { once: true });
        if (input.parentSignal.aborted) {
            abortChild();
        }
        records.set(childRunId, record);
        function cleanup() {
            input.parentSignal.removeEventListener("abort", abortChild);
            records.delete(childRunId);
        }
        return { record, cleanup };
    }
    function abortChildrenForTurn(parentTurnId, _reason) {
        for (const record of records.values()) {
            if (record.parentTurnId === parentTurnId && !record.abortController.signal.aborted) {
                record.abortController.abort();
            }
        }
    }
    function getActiveChildRunCount(parentTurnId) {
        if (parentTurnId === undefined) {
            return records.size;
        }
        let count = 0;
        for (const record of records.values()) {
            if (record.parentTurnId === parentTurnId) {
                count += 1;
            }
        }
        return count;
    }
    return {
        registerChildRun,
        abortChildrenForTurn,
        getActiveChildRunCount,
    };
}
//# sourceMappingURL=child-run-registry.js.map