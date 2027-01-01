// YLLA_GOVERNORATES_ONLY_V1
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const layout = read("../layouts/PublicLayout.jsx");
const page = read("../pages/public/GroupOutingsPage.jsx");
const browse = read("../components/public/trips/GoWithMeBrowse.jsx");
const css = read("../styles/public/pages/group-outings.css");
test("only the group browse route has an immersive navigation shell", () => {
    assert.ok(layout.includes('["/outings", "/go-with-me"].includes(pathname.replace'));
    assert.ok(layout.includes('pathname === "/" ? "yt-public yt-home-immersive"'));
    assert.match(css, /\.yt-public\.yt-group-immersive > header\.yt-new-nav\s*\{[^}]*position: absolute/);
});
test("group hero retains the full-page local image and both actions", () => {
    assert.match(page, /import groupHeroPhoto from "\.\.\/\.\.\/assets\/group-outings-hero\.webp"/);
    assert.match(page, /<BrowseHero ar=\{ar\}\/>/);
    assert.match(page, /to="\/outings\/new"/);
    assert.match(page, /to="\/account\/outings"/);
    assert.match(css, /object-fit: cover/);
    assert.match(css, /@media \(max-width: 680px\)/);
    assert.match(css, /prefers-reduced-motion: reduce/);
});
test("group filters, pagination and detail pages are retained", () => {
    assert.match(browse, /onApply\(\{\.\.\.draft,location_id:locationId,page:1\}\)/);
    assert.match(browse, /governorateLocationId/);
    assert.match(browse, /<TripPagination/);
    assert.match(browse, /<TripCard/);
    assert.match(page, /<TripForm/);
    assert.match(page, /<Detail/);
    assert.match(page, /className="yt-trip-crumb"/);
});
