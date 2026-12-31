import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { adminArabicLabels, adminArabicGroups, adminNavigationTitle } from "../src/utils/adminIntegrationRules.mjs";
import { groupPortalMenu } from "../src/utils/navigationRules.mjs";
const read = path => readFileSync(new URL("../src/" + path, import.meta.url), "utf8");

test("All 23 admin pages are present, protected and grouped", () => {
    const app = read("App.jsx");
    const admin = app.slice(app.indexOf('<ProtectedRoute portal="admin"'));
    assert.ok(admin.startsWith('<ProtectedRoute portal="admin"'));
    const slugs = Object.keys(adminArabicLabels);
    assert.equal(slugs.length, 23);
    const sidebar = read("components/dashboard/DashboardSidebar.jsx");
    for (const slug of slugs) {
        assert.ok(admin.includes('path="' + slug + '"'), slug);
        assert.ok(sidebar.includes('path: "/admin/' + slug + '"'), slug);
        assert.match(adminArabicLabels[slug], /[\u0600-\u06ff]/);
        assert.equal(adminNavigationTitle("/admin/" + slug, "fallback"), adminArabicLabels[slug]);
    }
    const groups = groupPortalMenu("admin", slugs.map(slug => ({ path: "/admin/" + slug })));
    assert.equal(new Set(groups.flatMap(group => group.items.map(item => item.path))).size, 23);
    for (const group of groups) assert.ok(adminArabicGroups[group.key]);
    assert.equal(adminNavigationTitle("/admin/unknown", "fallback"), "fallback");
    assert.equal(adminNavigationTitle("/admin", "fallback"), adminArabicLabels.dashboard);
});

test("All admin modules share one language preference", () => {
    for (const name of ["Dashboard","Users","Categories","Locations","Businesses","Services","Verifications","Bookings","FinanceDashboard","Payments","Refunds","Settlements","Withdrawals","Advertisements","Subscriptions","OperationsOverview","Availability","Offers","OutingPlanner","Ledger","Moderation"]) {
        assert.match(read("pages/admin/Admin" + name + ".jsx"), /useAdminCatalogLanguage\(\)/, name);
    }
    assert.match(read("layouts/DashboardLayout.jsx"), /<AdminLanguageProvider>/);
    assert.match(read("layouts/AdminLanguageProvider.jsx"), /localStorage.setItem\("yt-admin-language", next\)/);
    assert.match(read("components/dashboard/DashboardNavbar.jsx"), /toggleAdminLanguage/);
    assert.match(read("components/dashboard/DashboardSidebar.jsx"), /adminArabicLabels/);
});
