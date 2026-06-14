import { existsSync } from "node:fs";
import { join } from "node:path";
import { BonnieNativeSource } from "./bonnie-native-source.js";
import { OpenCodeAdapter } from "./opencode/index.js";
import { computeManifestChecksum } from "./checksum.js";
import { validateManifest } from "./manifest-validator.js";
const USE_OPENCODE_ENV = "USE_OPENCODE_ADAPTER";
const OPENCODE_SEARCH_PATHS = [
    ".opencode",
    "packages/opencode-agents/.opencode",
];
const BONNIE_MANIFEST_PATHS = [
    ".bonnie/project.json",
    ".bonnie/harness.json",
    "bonnie.harness.json",
];
const MIGRATION_GUIDE_PATH = "docs/plans/bonnie-acp-provider-harness/manifest-migration-guide.md";
export async function loadManifest(worktreeRoot) {
    const source = selectManifestSource(worktreeRoot);
    const rawManifest = await source.load(worktreeRoot);
    rawManifest.checksum = computeManifestChecksum(rawManifest);
    const validation = validateManifest(rawManifest);
    if (!validation.valid) {
        console.warn(`[manifest-loader] Manifest validation warnings for ${worktreeRoot}:`, validation.errors.map((e) => e.message).join("; "));
    }
    return rawManifest;
}
function selectManifestSource(worktreeRoot) {
    if (process.env[USE_OPENCODE_ENV] === "true") {
        console.warn(`[manifest-loader] Using OpenCode adapter (${USE_OPENCODE_ENV}=true). ` +
            `This is a deprecated compatibility mode. ` +
            `Please migrate to Bonnie-native format. See ${MIGRATION_GUIDE_PATH}`);
        return new OpenCodeAdapter();
    }
    const hasBonnieManifest = checkBonnieManifestExists(worktreeRoot);
    const hasOpenCodeDir = checkOpenCodeDirExists(worktreeRoot);
    if (!hasBonnieManifest && hasOpenCodeDir) {
        console.warn(`[manifest-loader] Found .opencode/ directory at ${worktreeRoot} but no ` +
            `.bonnie/project.json, .bonnie/harness.json, or bonnie.harness.json. ` +
            `The OpenCode adapter is frozen as of Phase 9. ` +
            `Please migrate your inventory to Bonnie-native format. ` +
            `See ${MIGRATION_GUIDE_PATH}`);
    }
    return new BonnieNativeSource();
}
function checkOpenCodeDirExists(worktreeRoot) {
    for (const relativePath of OPENCODE_SEARCH_PATHS) {
        if (existsSync(join(worktreeRoot, relativePath))) {
            return true;
        }
    }
    return false;
}
function checkBonnieManifestExists(worktreeRoot) {
    for (const relativePath of BONNIE_MANIFEST_PATHS) {
        if (existsSync(join(worktreeRoot, relativePath))) {
            return true;
        }
    }
    return false;
}
//# sourceMappingURL=manifest-loader.js.map