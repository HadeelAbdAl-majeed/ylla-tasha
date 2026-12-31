import test from "node:test";
import assert from "node:assert/strict";
import { adCards, categoryAdPlacement, offerAdPlacement, placementParams } from "./sponsoredPlacements.mjs";

const now = Date.parse("2026-12-25T12:00:00Z");
const ad = (changes = {}) => ({
    id: 1, business_id: 5, offer_id: null, title_en: "Coffee break", title_ar: "استراحة قهوة",
    business: { id: 5, name_en: "Example café", name_ar: "مقهى تجريبي" },
    type: "featured", starts_at: "2026-12-25T00:00:00Z", ends_at: "2026-12-26T00:00:00Z", ...changes
});
test("placement types and limits are allowlisted", () => {
    assert.deepEqual(placementParams("category", 3, 2), {type:"category",per_page:2,category_id:"3"});
    assert.deepEqual(placementParams("homepage_banner", undefined, 1), {type:"homepage_banner",per_page:1});
    for (const [type,category,limit] of [["external",1,1],["category","../5",1],["category",0,2],["featured",null,4],["featured",null,0]]) {
        assert.equal(placementParams(type,category,limit), null);
    }
});
test("category ads appear only in category browsing, not constrained search or later pages", () => {
    const query = {category_id:"5",q:"",location_id:"",date:"",min_price:"",max_price:"",sort:"latest",page:1};
    assert.equal(categoryAdPlacement(query), true);
    for (const changes of [{category_id:""},{q:"coffee"},{location_id:"2"},{date:"2026-12-27"},{min_price:"0"},{max_price:"20"},{sort:"price_asc"},{page:2}]) {
        assert.equal(categoryAdPlacement({...query,...changes}), false);
    }
});
test("sponsored offers stay outside filtered offer results", () => {
    assert.equal(offerAdPlacement(new URLSearchParams()), true);
    for (const key of ["offer_id","q","location_id","category_id","sort","page"]) {
        assert.equal(offerAdPlacement(new URLSearchParams({[key]:"2"})),false);
    }
});
test("valid cards use provider-filtered booking results and translated titles", () => {
    assert.deepEqual(adCards([ad()],"featured","ar",now,2), [{id:"1",name:"استراحة قهوة",provider:"مقهى تجريبي",to:"/explore?business_id=5",isSandbox:false}]);
    assert.equal(adCards([ad({title_ar:null})],"featured","ar",now,1)[0].name,"Coffee break");
});
test("sandbox campaigns are explicitly distinguished", () => {
    assert.equal(adCards([ad({is_sandbox:true})],"featured","en",now,1)[0].isSandbox,true);
    assert.equal(adCards([ad({is_sandbox:false})],"featured","en",now,1)[0].isSandbox,false);
});
test("sponsored offers use exact internal offer identity", () => {
    const offer = ad({type:"sponsored_offer",offer_id:14});
    assert.equal(adCards([offer],"sponsored_offer","en",now,1)[0].to,"/offers?offer_id=14");
    assert.deepEqual(adCards([{...offer,offer_id:"https://bad.test"}],"sponsored_offer","en",now,1),[]);
});
test("invalid, expired, future, private or wrong placement data stays hidden", () => {
    for (const changes of [
        {ends_at:"2026-12-25T12:00:00Z"}, {starts_at:"2026-12-25T12:00:01Z"}, {ends_at:"invalid"},
        {business_id:"/admin"}, {business:null}, {business:{id:6,name_en:"Wrong provider"}},
        {title_en:"",title_ar:" "},{offer_id:4},{type:"homepage_banner"},{id:0}
    ]) assert.deepEqual(adCards([ad(changes)],"featured","en",now,2),[]);
    assert.deepEqual(adCards(null,"featured","en",now,2),[]);
});
test("deduplication and caps preserve independent organic results", () => {
    const rows = [ad(),ad({id:2}),ad({id:3,business_id:6,business:{id:6,name_en:"Another café"}}),ad({id:4,business_id:7,business:{id:7,name_en:"Third café"}})];
    assert.deepEqual(adCards(rows,"featured","en",now,2).map(x=>x.id),["1","3"]);
    assert.equal(rows.length,4);
});
