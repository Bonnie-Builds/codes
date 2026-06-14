export function notLoggedInMessage() {
    return "Not logged in. Run `bonnie login` to authenticate. Create an account at https://bonnie.codes/cli/login";
}
export function authFailedMessage() {
    return "Authentication failed. Run `bonnie login` to re-authenticate.";
}
export function memoryUnavailableMessage() {
    return "Cloud memory is temporarily unavailable. Try again later.";
}
export function modelUnavailableMessage() {
    return "Model unavailable. Check your provider configuration.";
}
export function gitHubAccessFailedMessage() {
    return "GitHub repo access failed. Reinstall the Bonnie Codes GitHub App.";
}
export function genericErrorMessage(correlationId) {
    const base = "An error occurred.";
    if (correlationId !== undefined && correlationId.length > 0) {
        return `${base} [${correlationId}]`;
    }
    return base;
}
export function freeTierRepoLimitMessage() {
    return "Upgrade required: You've reached the free tier limit of 1 repo. Upgrade to Pro for unlimited repositories.";
}
export function monthlyTokenLimitMessage() {
    return "Monthly token limit reached. Your plan includes 10 million tokens per month. Upgrade or wait for your billing period to reset.";
}
export function storageLimitMessage() {
    return "Storage limit reached. Upgrade to Pro for more hosted memory.";
}
export function quotaUsageWarningMessage(usedPercent) {
    return `You've used ${usedPercent}% of your monthly quota. Upgrade to increase your limits.`;
}
export function hostedModelNotInPlanMessage() {
    return "Hosted models are not available on the Free plan. Upgrade to Pro to use Bonnie's hosted models or configure your own provider key.";
}
//# sourceMappingURL=cli-error-messages.js.map