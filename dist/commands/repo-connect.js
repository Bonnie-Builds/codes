const GITHUB_APP_INSTALL_URL = "https://github.com/apps/bonnie-codes/installations/new";
export function printRepoConnectHandoff(options = {}) {
    process.stdout.write("Bonnie Codes GitHub App connection\n" +
        "\n" +
        "Open this read-only GitHub App install URL and select the repositories Bonnie may index:\n" +
        `  ${GITHUB_APP_INSTALL_URL}\n` +
        "\n" +
        "This CLI command does not create or verify a GitHub installation record. " +
        "After installing the app, wait for the Bonnie control plane to sync the installation before running indexing.\n");
    if (options.repoHint !== undefined && options.repoHint.trim().length > 0) {
        process.stdout.write(`Requested repo hint: ${options.repoHint.trim()}\n`);
    }
}
//# sourceMappingURL=repo-connect.js.map