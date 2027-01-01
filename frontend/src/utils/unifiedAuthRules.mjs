import { customerAuthPath, safeCustomerReturn } from "./customerAuthRules.mjs";

// This allowlisted customer route is carried through the existing Google OAuth flow.
// It indicates navigation intent only, never authorization.
export const ownerIntentReturn = "/account/owner-application?portal=owner";

export function selectedAuthIntent(portal, returnTo, mode = "login") {
    if (mode === "register") return "customer";
    if (portal === "owner" || portal === "customer") return portal;
    return returnTo === ownerIntentReturn ? "owner" : "customer";
}

export function customerDestination(returnTo) {
    return returnTo === ownerIntentReturn ? "/explore" : safeCustomerReturn(returnTo);
}

export function sharedAuthPath(mode, returnTo, explore, intent) {
    const path = customerAuthPath(mode, customerDestination(returnTo), explore);
    return mode === "login" && intent === "owner" ? path + "&portal=owner" : path;
}

export function googleAuthReturn(intent, destination) {
    return intent === "owner" ? ownerIntentReturn : customerDestination(destination);
}

export function authenticatedDestination(user, intent, destination) {
    if (!user || user.role !== "customer" || user.status !== "active") return null;
    if (intent === "owner") return user.owner_status === "approved" ? "/owner/dashboard" : "/account/owner-application";
    return customerDestination(destination);
}
