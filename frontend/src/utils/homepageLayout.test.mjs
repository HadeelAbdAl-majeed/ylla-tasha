import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../pages/public/HomePage.jsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../styles/public/pages/home-theme.css", import.meta.url), "utf8");

test("homepage follows the approved first design's discovery sequence", () => {
    const sections = ['className="yt-new-hero"', '<HomeSearch ar=', 'id="home-categories"', 'id="experiences"', 'className="yt-new-feature-grid"', 'id="destinations"', 'className="yt-new-offers-band"', 'id="why-ylla-tasha"'];
    let previous = -1;
    for (const section of sections) {
        const current = page.indexOf(section);
        assert.ok(current > previous, section);
        previous = current;
    }
    assert.match(css, /url\("\/images\/home\/theme\/hero-salt-friends\.webp"\)/);
    assert.doesNotMatch(page, /className="yt-new-tabs"/);
});

test("search retains existing validated filters and navigation", () => {
    for (const field of ["location", "activity", "date", "budget"]) {
        assert.ok(page.includes('name="' + field + '"'));
    }
    assert.match(page, /navigate\(homeExploreUrl\(filters\)\)/);
    assert.match(page, /getSearchOptions\(controller.signal\)/);
    assert.match(page, /getHomeData\(controller.signal\)/);
    assert.match(page, /governorateLocations\(options.locations/);
    assert.match(page, /min=\{today\}/);
});

test("group, planner, offers, destinations and live experience links are preserved", () => {
    for (const feature of ["EventsCommunitySection", "HomeFeatures", "WildJordanSection", "JordanJourneySection", "PopularDestinationsSection", "CommunityGallery", "ExperienceCard"]) {
        assert.ok(page.includes("<" + feature), feature);
    }
    assert.ok(page.includes('id="group-trips"'));
    assert.ok(page.includes('to="/outings"'));
    assert.ok(page.includes('to="/planner"'));
    assert.ok(page.includes('to="/planner?mode=budget"'));
    assert.ok(page.includes('to="/offers"'));
    assert.match(page, /homeDestinationTarget\(d,\s*(?:options\.)?locations\)/);
    assert.match(page, /experiences.slice\(0,3\).map\(e=>/);
    assert.match(page, /offers.slice\(0,6\).map\(o=>/);
});


test("homepage immersive hero keeps its own route style, real photo, search and navigation", () => {
    const layout = readFileSync(new URL("../layouts/PublicLayout.jsx", import.meta.url), "utf8");
    assert.ok(layout.includes('pathname === "/" ? "yt-public yt-home-immersive" :'));
    assert.ok(layout.includes('<PublicNavbar'));
    assert.ok(layout.includes('<Outlet context={{ language }}'));
    const hero = page.slice(page.indexOf('<section className="yt-new-hero"'), page.indexOf('</section>', page.indexOf('<section className="yt-new-hero"')));
    assert.ok(hero.includes('to="/explore"'));
    assert.ok(hero.includes('to="/planner"'));
    assert.ok(hero.includes('yt-immersive-actions'));
    assert.match(css, /\.yt-public\.yt-home-immersive > \.yt-new-nav/);
    assert.match(css, /hero-salt-friends\.webp/);
    assert.match(css, /@media\(max-width:680px\)/);
});
