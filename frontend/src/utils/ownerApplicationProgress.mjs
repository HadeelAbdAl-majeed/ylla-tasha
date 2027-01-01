// Only server-reported owner_status advances the application.
// "ready" means owner access approved, not that business onboarding is completed.
export function ownerApplicationProgress(status) {
    switch (status) {
        case "not_applied": return ["current", "upcoming", "upcoming"];
        case "pending": return ["complete", "current", "upcoming"];
        case "approved": return ["complete", "complete", "ready"];
        case "rejected": return ["complete", "attention", "upcoming"];
        case "suspended": return ["paused", "paused", "paused"];
        default: return ["unknown", "unknown", "unknown"];
    }
}
export function missingOwnerDocuments(documents) {
    if (!Array.isArray(documents)) return [];
    return ["identity", "business_registration"].filter(type =>
        !documents.some(document => document?.document_type === type));
}
