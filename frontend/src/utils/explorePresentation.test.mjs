import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { emptyExploreQuery, buildExploreApiParams } from "./exploreSearchRules.mjs";
import { exploreFilterSummaries, removeExploreFilter, exploreResultRange, exploreCardFacts } from "./explorePresentation.mjs";

const options = { locations: [
    {id:1,name_en:"Jordan",name_ar:"الأردن",type:"country"},
    {id:2,name_en:"Amman",name_ar:"عمان",type:"governorate",parent_id:1},
    {id:3,name_en:"Amman",name_ar:"عمان",type:"city",parent_id:2}
], categories: [{id:6,name_en:"Cafés",name_ar:"المقاهي"}] };

test("applied chips represent the real category and disambiguated location in both languages", () => {
    const query = {...emptyExploreQuery, location_id:"3",category_id:"6",max_price:"0"};
    const en = exploreFilterSummaries(query,options,"en");
    const ar = exploreFilterSummaries(query,options,"ar");
    assert.deepEqual(en.slice(0,2),[{key:"location_id",label:"Amman — City"},{key:"category_id",label:"Cafés"}]);
    assert.equal(ar[0].label,"عمان — مدينة");
    assert.equal(ar[1].label,"المقاهي");
    assert.equal(en[2].key,"max_price");
    assert.match(en[2].label,/0\.000/);
});
test("removing an applied filter retains other fields and sorting, resets page", () => {
    const query = {...emptyExploreQuery, location_id:"3", category_id:"6",sort:"price_desc",page:3,max_price:"0"};
    const updated = removeExploreFilter(query,"category_id");
    assert.deepEqual(buildExploreApiParams(updated),{page:1,per_page:6,sort:"price_desc",location_id:"3",max_price:"0"});
    assert.equal(removeExploreFilter(query,"sort"),query);
    assert.equal(query.category_id,"6");
});
test("result range uses server page, count and total without inventing unavailable items", () => {
    assert.deepEqual(exploreResultRange({currentPage:2,total:8,items:[{},{}]}),{first:7,last:8,total:8});
    assert.equal(exploreResultRange({currentPage:2,total:6,items:[]}),null);
});
test("cards preserve zero and dated pricing, refuse invented ratings", () => {
    assert.deepEqual(exploreCardFacts({price:"12.500",available_from_price:"0.000",published_reviews_count:0,published_reviews_avg_rating:5}),{price:0,from:true,rating:null});
    assert.deepEqual(exploreCardFacts({price:"12.500",published_reviews_count:3,published_reviews_avg_rating:"4.5"}),{price:12500,from:false,rating:{score:4.5,reviews:3}});
    assert.equal(exploreCardFacts({price:null}).price,null);
});
test("new UI retains offered date, validated API, canonical return link, native filter dialog and responsive scope", () => {
    const page = readFileSync(new URL("../pages/public/ExplorePage.jsx",import.meta.url),"utf8");
    const card = readFileSync(new URL("../components/public/explore/OutingCard.jsx",import.meta.url),"utf8");
    const css = readFileSync(new URL("../styles/public/pages/explore.css",import.meta.url),"utf8");
    for (const token of ["validateExploreQuery","useCatalogResults(searchExploreOutings, buildPlaceApiParams(query)","dialog.current?.showModal()","date: draft.date","serializeMergedExploreQuery(next)","governorateLocations(options.data.locations"]) assert.ok(page.includes(token),token);
    assert.match(card,/activityPath\(item,date\)/);
    assert.match(card,/state=\{state\}/);
    assert.match(card,/resolveMedia\(item.primary_media\)/);
    assert.match(card,/onError=\{\(\)=>setFailed\(true\)\}/);
    assert.doesNotMatch(card,/Favorites coming soon|<Heart/);
    assert.match(css,/\.yt-public \.yt-mega-explore \.yt-explore-grid \{ grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
});
