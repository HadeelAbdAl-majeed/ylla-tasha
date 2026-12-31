import test from "node:test";
import assert from "node:assert/strict";
import {offerSuffix,offerQuery,visibleDeal} from "./promotions.mjs";
import {checkoutPath} from "./checkoutRules.mjs";
import {safeCustomerReturn} from "./customerAuthRules.mjs";
test("offer survives login and checkout without authorizing price overrides",()=>{
    const suffix=offerSuffix(new URLSearchParams("offer=7&min=2&price=0"));
    assert.equal(suffix,"&offer=7&min=2");
    const path=checkoutPath(6,"2027-01-01",3,2)+suffix;
    assert.equal(safeCustomerReturn(path),path);
    for(const q of ["offer=-1","offer=0","offer=1&min=1001","offer=1%26admin","offer=9007199254740992"])assert.equal(offerSuffix(new URLSearchParams(q)),"");
});
test("filters are encoded and limited to allowed query keys",()=>{
    const q=new URLSearchParams(offerQuery(new URLSearchParams("q=a%26b&sort=discount&location_id=4&category_id=3&admin=1")));
    assert.equal(q.get("q"),"a&b");assert.equal(q.get("rank"),"discount");
    assert.equal(q.get("location_id"),"4");assert.equal(q.get("category_id"),"3");assert.ok(!q.has("admin"));
});
test("exclude expired, broken and non-discounted offers",()=>{
    const d={id:2,experience:{id:4},original_fils:1000,final_fils:700,ends_at:"2027-01-01T00:00:00Z"};
    const end=Date.parse(d.ends_at);
    assert.ok(visibleDeal(d,end-1));assert.ok(!visibleDeal(d,end));
    assert.ok(!visibleDeal({...d,final_fils:1000},0));assert.ok(!visibleDeal({...d,experience:null},0));
});
