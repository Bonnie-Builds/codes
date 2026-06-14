export function buildProvenance(params) {
    return {
        sourcePath: params.sourcePath,
        sourceFormat: "opencode",
        normalizedId: params.normalizedId,
        adapterVersion: params.adapterVersion,
        version: 1,
    };
}
//# sourceMappingURL=provenance.js.map