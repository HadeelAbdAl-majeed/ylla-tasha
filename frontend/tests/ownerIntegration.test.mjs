import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ownerArabicLabels, ownerArabicGroups, normalizeOwnerLanguage } from "../src/utils/ownerIntegrationRules.mjs";
import { groupPortalMenu } from "../src/utils/navigationRules.mjs";
const read = path => readFileSync(new URL("../src/" + path, import.meta.url), "utf8");
test("All fourteen owner modules are routed and grouped exactly once", () => {
    const routes = read("App.jsx"), layout = read("layouts/OwnerLayout.jsx");
    const slugs = Object.keys(ownerArabicLabels);
    assert.equal(slugs.length, 14);
    for (const slug of slugs) {
        assert.ok(routes.includes('path="' + slug + '"'), slug);
        assert.ok(layout.includes('path: "/owner/' + slug + '"'), slug);
        assert.match(ownerArabicLabels[slug], /[\u0600-\u06ff]/);
    }
    assert.match(routes, /<ProtectedRoute portal="owner"/);
    const groups = groupPortalMenu("owner", slugs.map(slug => ({ path: "/owner/" + slug })));
    assert.equal(groups.flatMap(group => group.items).length, 14);
    for (const group of groups) assert.ok(ownerArabicGroups[group.key]);
});
test("Owner language is shared by the bilingual modules and persists safely", () => {
    assert.equal(normalizeOwnerLanguage("ar"), "ar");
    for (const value of [undefined, null, "en", "bad"]) assert.equal(normalizeOwnerLanguage(value), "en");
    for (const name of ["Businesses","Services","Availability","Bookings","Verifications","Media","Offers","Reviews","Subscriptions","Advertisements","Profile"]) {
        const source = read("pages/owner/Owner" + name + ".jsx");
        assert.match(source, /useOwnerLanguage\(\)/, name);
        assert.doesNotMatch(source, /useTranslation\(/, name);
    }
    for (const name of ["OwnerBookingActions","OwnerFinancePage"]) assert.match(read("components/management/" + name + ".jsx"), /useOwnerLanguage\(\)/);
    assert.match(read("layouts/OwnerLayout.jsx"), /<OwnerLanguageProvider>/);
    assert.match(read("layouts/OwnerLanguageProvider.jsx"), /localStorage.setItem\("yt-language", next\)/);
});
