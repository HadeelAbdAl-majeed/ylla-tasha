import { safeAvatarPath } from "./ownerProfileRules.mjs";

// Accept only filenames produced by Laravel's public avatar storage.
export function profileAvatarUrl(path, baseURL = "") {
    const safe = safeAvatarPath(path);
    return safe ? String(baseURL || "").replace(/\/+$/, "") + "/storage/" + safe : null;
}

// Update only the avatar of the currently authenticated account.
// Ignore missing/invalid fields and responses belonging to a different account.
export function mergeProfileAvatar(current, profile) {
    if (!current || !profile || current.id == null || profile.id == null
        || String(current.id) !== String(profile.id) || !Object.hasOwn(profile, "avatar")
        || (profile.avatar !== null && !safeAvatarPath(profile.avatar))) return current;
    return current.avatar === profile.avatar ? current : { ...current, avatar: profile.avatar };
}
