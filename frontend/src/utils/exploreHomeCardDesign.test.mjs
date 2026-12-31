import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const card = read("../components/public/explore/OutingCard.jsx");
const explore = read("../styles/public/pages/explore-unified.css");
const home = read("../styles/public/pages/home-theme.css");

test("Explore shares the Home card surface, inset image and arrow with functional Explore content", () => {
    const scope = explore.split("/* Explore adopts the Home premium experience-card design")[1];
    assert.ok(scope);
    for (const property of ["background: #fcfaf5", "border-radius: 24px", "border-radius: 17px"]) {
        assert.ok(home.includes(property), property);
        assert.ok(scope.includes(property), property);
    }
    assert.ok(home.includes("aspect-ratio: 1.85"));
    assert.ok(scope.includes("aspect-ratio: 1.45"));
    assert.ok(scope.includes("font-size: clamp(16px, 4.65cqi, 20px)"));
    assert.ok(scope.includes("font-size: clamp(14px, 4.3cqi, 18px)"));
    assert.match(card, /Check availability/);
    assert.match(card, /<ArrowRight size=\{14\} aria-hidden="true"\/>/);
    for (const token of ["FavoriteButton", "activityPath(item,date)", "state={state}", "rating.score", "item.venuePhoto", "item.duration_minutes", "pricingUnit(item.pricing_unit,ar)", "yt-mega-explore-category-label"]) assert.ok(card.includes(token), token);
    assert.match(scope, /flex-wrap: wrap/);
    assert.match(scope, /prefers-reduced-motion: reduce/);
});
