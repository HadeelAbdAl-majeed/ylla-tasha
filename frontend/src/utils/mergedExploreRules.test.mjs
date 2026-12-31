import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { exploreCategories, readMergedExploreQuery, serializeMergedExploreQuery, mergedExploreUrl, legacyPlacesTarget, buildPlaceApiParams, resetExplorePages, mergedExploreDefaults, searchFilteredPlaces } from "./mergedExploreRules.mjs";

test("legacy Places route and old Explore links preserve place filters", () => {
    assert.equal(legacyPlacesTarget("?q=Amman&location_id=3&category_id=7&sort=name&page=2"), "/explore?q=Amman&location_id=3&category_id=7&sort=name&place_page=2");
    assert.equal(legacyPlacesTarget("", "#saved"), "/explore#saved");
    assert.equal(legacyPlacesTarget("?page=-3&category_id=bad"), "/explore");
    const query = readMergedExploreQuery("q=Cafe&category_id=6&location_id=8&sort=name&page=2&place_page=3&view=experiences&min_price=0&date=2027-01-15");
    assert.deepEqual(buildPlaceApiParams(query), {page:3,per_page:6,sort:"name",q:"Cafe",location_id:"8",category_id:"6",date:"2027-01-15",min_price:"0"});
    assert.deepEqual(readMergedExploreQuery(serializeMergedExploreQuery(query)), query);
    assert.equal(resetExplorePages(query,{category_id:"7"}).place_page,1);
    assert.equal(mergedExploreUrl(mergedExploreDefaults),"/explore");
    assert.equal(readMergedExploreQuery("sort=price_asc").sort,"latest");
});
test("ordinary and budget search use the actual business endpoint", async () => {
    const signal = new AbortController().signal;
    const result = {data:[{id:1}],total:1,current_page:1,last_page:1};
    const params = buildPlaceApiParams(readMergedExploreQuery("q=Amman&min_price=0&max_price=20"));
    assert.equal(await searchFilteredPlaces(params,signal,async (p,s) => {assert.deepEqual(p,params);assert.equal(s,signal);return result;},()=>assert.fail("Unexpected services request")),result);
});
test("date and budget filter matches unique places with available service across all pages; no base-price filtering of slot override", async () => {
    const signal = new AbortController().signal;
    const seen = [];
    const response = (page, items, last) => ({data:items,current_page:page,total:3,last_page:last});
    const place = async (p,s) => {
        seen.push(["places",p]);assert.equal(s,signal);assert.equal(p.q,"Amman");assert.equal(p.category_id,"7");assert.equal(p.location_id,"4");assert.equal(p.min_price,undefined);assert.equal(p.date,undefined);
        return p.page===1 ? response(1,[{id:4},{id:2}],2) : response(2,[{id:3},{id:1}],2);
    };
    const service = async (p,s) => {
        seen.push(["services",p]);assert.equal(s,signal);assert.equal(p.date,"2027-01-15");assert.equal(p.max_price,"20");assert.equal(p.q,undefined);assert.equal(p.category_id,undefined);
        return p.page===1 ? response(1,[{id:9,business_id:2},{id:10,business_id:2}],2) : response(2,[{id:11,business:{id:3}}],2);
    };
    const params = {...buildPlaceApiParams(readMergedExploreQuery("q=Amman&category_id=7&location_id=4&max_price=20&date=2027-01-15&place_page=2")),per_page:1};
    assert.deepEqual(await searchFilteredPlaces(params,signal,place,service),{data:[{id:3}],total:2,last_page:2,current_page:2});
    assert.equal(seen.length,4);
    const noMatch=await searchFilteredPlaces(params,signal,()=>assert.fail("No need to fetch businesses"),async ()=>({data:[],total:0,current_page:1,last_page:1}));
    assert.equal(noMatch.total,0);
});
test("all real valid categories are retained, prioritizing requested categories without hardcoded IDs", () => {
    const categories = [
        {id:44,slug:"stay-and-dine",name_en:"Stay & Dine"},
        {id:91,slug:"cafes",name_en:"Cafés"},
        {id:88,slug:"hotels",name_en:"Hotels"},
        {id:77,slug:"restaurants",name_ar:"مطاعم"},
        {id:5,slug:"other",name_en:"Other"},
        {id:88,slug:"hotels",name_en:"Hotels"},
        {id:6,slug:"disabled",name_en:"Disabled",is_active:false},
        {id:"bad",name_en:"Invalid"}
    ];
    assert.deepEqual(exploreCategories(categories).map(item=>item.id),[88,77,91,44,5]);
    assert.equal(categories[0].id,44);
});
test("bookable-only page redirects retired routes, favorites, category ads and booking context", () => {
    const read = path => readFileSync(new URL(path,import.meta.url),"utf8");
    const app = read("../App.jsx");
    const page = read("../pages/public/ExplorePage.jsx");
    const card = read("../components/public/explore/OutingCard.jsx");
    const footer = read("../components/public/layout/PublicFooter.jsx");
    assert.match(app,/path="places" element=\{<LegacyPlacesRedirect/);
    assert.match(app,/path="places\/:id" element=\{<LegacyActivityRedirect/);
    assert.match(app,/path="activities\/\*" element=\{<LegacyActivityRedirect/);
    assert.doesNotMatch(app,/PlacesPage mode="detail"/);
    assert.match(app,/path="experiences\/:id"/);
    assert.match(page,/useCatalogResults\(searchExploreOutings, buildPlaceApiParams\(query\)/);
    assert.doesNotMatch(page,/visitsFavorite|yt-outing-bookable-filter/);
    assert.match(page,/useExperienceFavorites\(items.map\(item=>item.id\)/);
    assert.match(page,/date: draft.date/);
    assert.match(page,/placement="category"/);
    assert.match(card,/activityPath\(item,date\)/);
    assert.match(card,/FavoriteButton/);
    assert.doesNotMatch(footer,/"\/places"/);
});
test("desktop sidebar and mobile dialog share one filter draft and preserve the category strip", () => {
    const page = readFileSync(new URL("../pages/public/ExplorePage.jsx",import.meta.url),"utf8");
    const css = readFileSync(new URL("../styles/public/pages/explore-unified.css",import.meta.url),"utf8");
    assert.match(page,/className="yt-unified-sidebar-form"/);
    assert.equal((page.match(/\{fields\(\)\}/g) || []).length, 2);
    assert.match(page,/category_id: draft.category_id/);
    assert.doesNotMatch(page,/yt-unified-radio-group|yt-unified-subcategory|getRootCategory/);
    assert.match(page,/location_id: draft.location_id/);
    assert.match(page,/locations=\{options.data.locations\}/);
    assert.match(page,/<CategoryStrip categories=\{options.data.categories\}/);
    assert.match(css,/\.yt-public \.yt-unified-workspace\s*\{[^}]*grid-template-columns:/);
    assert.match(css,/\.yt-unified-sidebar-form\s*\{ display: none; \}/);
});

test("one outing card renders real bookings only; no split sections", () => {
    const page = readFileSync(new URL("../pages/public/ExplorePage.jsx",import.meta.url),"utf8");
    assert.match(page,/useCatalogResults\(searchExploreOutings, buildPlaceApiParams\(query\), !invalid && \(!query.location_id \|\| options.status === "ready"\)\)/);
    assert.match(page,/<OutingCard/);
    assert.doesNotMatch(page,/ExploreResultCard|Experiences & activities|yt-unified-view-tabs|yt-unified-experiences/);
});
