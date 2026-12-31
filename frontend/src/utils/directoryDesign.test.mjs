import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { destinationGovernorates, governoratePhotos } from "./governoratePhotos.mjs";

const page = readFileSync(new URL("../pages/public/PlacesPage.jsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../styles/public/pages/places.css", import.meta.url), "utf8");
const details = readFileSync(new URL("../styles/public/pages/experience-details.css", import.meta.url), "utf8");

test("directory headings follow the bilingual design system and bounded title sizes", () => {
    assert.match(css, /\.yt-public \.yt-places\s*\{[^}]*--yt-font-heading:\s*var\(--yt-font-body\)/);
    assert.match(css, /\.yt-public\[dir="rtl"\] \.yt-places\s*\{\s*font-family: var\(--yt-ds-font-ar\)/);
    assert.match(css, /\.yt-public \.yt-places :is\(h1,h2,h3\)\s*\{\s*font-family: inherit !important/);
    assert.match(css, /\.yt-place-intro h1\s*\{[^}]*font-size: 36px/);
    assert.match(css, /\.yt-place-intro h1\s*\{\s*font-size: 28px/);
    assert.match(css, /\.yt-place-card h2\s*\{[^}]*font-size: 18px/);
    assert.match(css, /\.yt-place-thumb\s*\{[^}]*width: 72px/);
    assert.match(css, /minmax\(0,1fr\)/);
    assert.doesNotMatch(css, /Playfair Display/);
});
test("destinations is a region index, never an information-post page", () => {
    for (const value of ["getDiscoveryLocations", "destinationGovernorates(locations)", "/explore?location_id=${location.id}"]) assert.ok(page.includes(value),value);
    assert.doesNotMatch(page,/\/api\/discovery\/businesses|function Detail|Plan your visit|Independent visit|ReportButton|FavoriteButton/);
    assert.match(page,/aria-current="page"/);
    assert.match(css,/\.yt-destination-previews\s*\{[^}]*grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
    assert.doesNotMatch(page,/function Pages|setParams/);
});
test("detail title scale is last and mobile booking remains ahead of content", () => {
    const scope = details.split("/* MEGA13.5.1.2:").at(-1);
    assert.match(scope, /\.yt-detail-title h1\s*\{\s*font-size: 36px/);
    assert.match(scope, /\.yt-detail-empty h1\s*\{\s*font-size: 28px/);
    assert.match(scope, /flex-direction: column; align-items: stretch/);
    assert.match(details, /grid-template-areas: "booking" "info"/);
    assert.match(details, /grid-template-areas: "info booking"/);
});

test("all twelve destination cards use existing governorate IDs, real licensed photos and no city duplicates", () => {
    const locations = governoratePhotos.map((p,i)=>({id:100+i,name_en:p.nameEn,type:"governorate"}));
    locations.push({id:999,name_en:"Amman",type:"city"},{id:9999,name_en:"Jordan",type:"country"});
    const cards = destinationGovernorates(locations.reverse());
    assert.equal(cards.length,12);
    assert.deepEqual(cards.map(c=>c.location.id),Array.from({length:12},(_,i)=>100+i));
    for(const {photo} of cards){
        assert.ok(photo.artist && photo.source && photo.license);
        const image = readFileSync(new URL(photo.image));
        assert.equal(image.subarray(0,2).toString("hex"),"ffd8");
    }
});

test("destination showcase opens a preview into a full-width backdrop and supports reduced motion", () => {
    assert.match(css, /@keyframes yt-destination-expand/);
    assert.match(css, /width:var\(--yt-open-width\)/);
    assert.match(css, /to \{inset:0;width:100%;height:100%/);
    assert.match(css, /prefers-reduced-motion:reduce/);
    assert.match(page, /getBoundingClientRect/);
    assert.match(page, /prefers-reduced-motion: reduce/);
});

test("destination slideshow supports direct selection, previous/next, pause and visibility", () => {
    assert.match(page, /const INTERVAL = 6500/);
    assert.match(page, /window.setTimeout\(\(\)=>go\(slide.index\+1\),INTERVAL\)/);
    assert.match(page, /Pause slideshow/);
    assert.match(page, /visibilitychange/);
    assert.match(page, /<select value=\{slide.index\}/);
    assert.match(page, /items.map/);
    assert.match(page, /Previous destination/);
    assert.match(page, /Next destination/);
    assert.match(page, /photo.licenseUrl/);
});
