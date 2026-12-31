const publicLinks = [
    { key: "home", to: "/", en: "Home", ar: "الرئيسية", group: "discover" },
    { key: "explore", to: "/explore", en: "Explore", ar: "استكشف الطشات", group: "discover" },
    { key: "destinations", to: "/destinations", en: "Destinations", ar: "الوجهات", group: "discover" },
    { key: "trips", to: "/outings", en: "Group outings", ar: "الطلعات الجماعية", group: "plan" },
    { key: "offers", to: "/offers", en: "Offers", ar: "العروض", group: "discover" },
    { key: "planner", to: "/planner", en: "Plan an outing", ar: "مخطط الطشات", group: "plan" },
];

export function publicNavigation(language) {
    const lang = language === "ar" ? "ar" : "en";
    return publicLinks.map(link => ({ key: link.key, to: link.to, label: link[lang], group: link.group }));
}

export function publicLinkState(to, pathname, hash = "") {
    if (to.startsWith("/#")) {
        const active = pathname === "/" && hash === to.slice(1);
        return { active, current: active ? "location" : undefined };
    }
    const exact = pathname === to;
    return { active: exact || (to === "/explore" && /^\/(?:places|activities)(?:\/[^/]+)?\/?$/.test(pathname)) || (to === "/outings" && pathname.startsWith("/outings/")) || (to === "/explore" && /^\/experiences\/[^/]+\/?$/.test(pathname)), current: exact ? "page" : undefined };
}

const groups = {
    admin: [
        ["overview", "Overview", ["dashboard"]],
        ["catalog", "People & catalog", ["users", "categories", "locations", "businesses", "services", "verifications"]],
        ["operations", "Operations", ["bookings", "availability", "operations", "trips", "ai-plans"]],
        ["growth", "Growth", ["offers", "advertisements", "subscriptions"]],
        ["finance", "Finance", ["finance", "payments", "refunds", "settlements", "withdrawals", "ledger"]],
        ["trust", "Trust & safety", ["reviews", "reports"]],
    ],
    owner: [
        ["overview", "Overview", ["dashboard"]],
        ["catalog", "Business & catalog", ["businesses", "services", "media", "verifications"]],
        ["operations", "Bookings & availability", ["bookings", "availability"]],
        ["growth", "Marketing & reputation", ["offers", "advertisements", "reviews", "subscriptions"]],
        ["finance", "Finance", ["wallet", "withdrawals"]],
        ["account", "Account", ["profile"]],
    ],
};

export function portalLinkActive(path, pathname) {
    const normalized = pathname.replace(/\/+$/, "") || "/";
    return normalized === path || (path.endsWith("/dashboard") && normalized === path.slice(0, -10));
}

export function groupPortalMenu(portal, menu) {
    const consumed = new Set();
    const result = (groups[portal] || []).map(([key, title, paths]) => {
        const items = paths.flatMap(slug => menu.filter(item => item.path === `/${portal}/${slug}` && !consumed.has(item.path)).slice(0, 1));
        items.forEach(item => consumed.add(item.path));
        return { key, title, items };
    }).filter(group => group.items.length);
    // Preserve future modules rather than silently hiding a route.
    const extra = menu.filter(item => !consumed.has(item.path));
    if (extra.length) result.push({ key: "other", title: "Other", items: extra });
    return result;
}
