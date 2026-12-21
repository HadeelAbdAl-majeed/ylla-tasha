export function canAccessPortal(user, portal) {
    if (!user || user.status !== "active") {
        return false;
    }

    if (portal === "admin") {
        return user.role === "admin";
    }

    if (portal === "owner") {
        return (
            user.role === "customer" &&
            user.owner_status === "approved"
        );
    }

    if (portal === "customer") {
        return user.role === "customer";
    }

    return false;
}

export function getUserPortal(user) {
    if (canAccessPortal(user, "admin")) return "admin";
    if (canAccessPortal(user, "owner")) return "owner";
    if (canAccessPortal(user, "customer")) return "customer";

    return null;
}