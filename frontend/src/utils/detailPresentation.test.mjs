import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../pages/public/ExperienceDetailsPage.jsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../styles/public/pages/experience-details.css", import.meta.url), "utf8");

test("gallery skips absent provider media and preserves the real-photo viewer", () => {
    assert.match(page, /if \(!photos\.length\) return null;/);
    assert.match(page, /resolveMedia\(item\)/);
    assert.match(page, /showModal\(\)/);
    assert.doesNotMatch(page, /yt-detail-photo-empty|<Heart\b/);
});
test("booking is first in the DOM and keeps date, slot, quantity and explore return", () => {
    assert.match(page, /<div className="yt-detail-grid">\s*<ExperienceBooking[^>]+searchDate=\{searchDate\}[^>]+resumeSlot=\{resumeSlot\}[^>]+resumeQuantity=\{resumeQuantity\}[^>]+exploreReturn=\{returnTo\}/);
    assert.match(css, /grid-template-areas: "info booking"/);
    assert.match(css, /grid-template-areas: "booking" "info"/);
});
test("details use shared palette, preserve reviews and reuse compact discovery cards", () => {
    assert.match(css, /var\(--yt-ds-primary\)/);
    assert.match(css, /var\(--yt-ds-font-ar\)/);
    assert.match(page, /<Reviews experience=\{experience\}/);
    assert.match(page, /<ExploreResultCard key=\{item.id\}/);
    assert.match(page, /safeExploreReturn\(location.state\?\.returnTo\)/);
});

test("registered photo credits are removed from post and gallery, but retained in Terms", () => {
    const support = readFileSync(new URL("../pages/public/SupportPage.jsx", import.meta.url), "utf8");
    assert.doesNotMatch(page, /PhotoCredits|yt-detail-photo-credits/);
    assert.match(page, /publicExperienceDescription\(localized\(experience, "description", ar\)\)/);
    assert.match(support, /kind==="terms"&&<PhotoAttributionRegistry/);
    assert.match(support, /href=\{photo.source\}/);
});
