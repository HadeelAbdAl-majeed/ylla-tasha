// YLLA_GOVERNORATES_ONLY_V1
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const page = read("../pages/public/OffersPage.jsx");
const css = read("../styles/public/pages/offers.css");
const nav = read("../styles/public/components/theme-shell.css");
test("offers hero spans the viewport and shares the public navigation background", () => {
    assert.match(css, /\.yt-public \.yt-deals\{margin:0;/);
    assert.match(css, /\.yt-deals \.hero\{background:var\(--yt-ds-deep\);[^}]*border-radius:0/);
    assert.match(nav, /background:\s*var\(--yt-ds-deep\)/);
    assert.match(css, /\.yt-deals \.yt-deals-content\{max-width:1240px/);
    assert.match(page, /<section className="hero"><div className="yt-deals-hero-inner">/);
    assert.match(page, /<\/p><\/div><\/section>\s*<div className="yt-deals-content">/);
});
test("offers headline, percentage watermark, filters and booking links stay in place", () => {
    assert.match(page, /More outings\. Less spending\./);
    assert.match(page, /LOCAL OFFERS/);
    assert.match(css, /content:'%'/);
    assert.match(page, /offerQuery\(requestParams\)/);
    assert.match(page, /governorateLocationId/);
    assert.match(page, /visibleDeal\(d,now\)/);
    assert.match(page, /<Terms deal=\{selected\}/);
    assert.match(page, /"\/experiences\/"\+deal\.experience\.id/);
});
