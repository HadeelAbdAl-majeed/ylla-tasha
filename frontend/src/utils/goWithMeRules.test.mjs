import test from "node:test";
import assert from "node:assert/strict";
import { readCommunityFilters, communitySearch, communityApiFilters, participationPreferences, preferenceLabels, validDay } from "./goWithMeRules.mjs";
test("community query round trips valid filters and preserves zero cost",()=>{
    const f=readCommunityFilters(new URLSearchParams("location_id=4&category_id=12&from=2027-01-02&to=2027-01-05&audience=women&age=25&budget=0&sort=price_asc&page=3"));
    assert.deepEqual(readCommunityFilters(communitySearch(f)),f);
    assert.equal(communityApiFilters(f).budget,"0");
    assert.equal("page" in communityApiFilters(f),false);
});
test("malformed dates, ages, ranges and unsupported sorts are discarded",()=>{
    const f=readCommunityFilters(new URLSearchParams("from=2027-01-05&to=2027-01-01&age=17&audience=invalid&sort=bad&budget=1e3&page=0"));
    assert.equal(f.to,"");assert.equal(f.age,"");assert.equal(f.audience,"");assert.equal(f.sort,"soonest");assert.equal(f.budget,"");assert.equal(f.page,1);
    assert.equal(validDay("2027-02-29"),false);assert.equal(validDay("2038-01-01"),false);
});
test("participation preferences are optional and age range ordered",()=>{
    assert.deepEqual(participationPreferences({}),{audience:"anyone",cost_basis:"estimate",min_age:null,max_age:null});
    assert.deepEqual(participationPreferences({audience:"families",min_age:"20",max_age:"40",cost_basis:"shared_total"}),{audience:"families",min_age:20,max_age:40,cost_basis:"shared_total"});
    for(const v of [{min_age:17},{max_age:100},{min_age:40,max_age:20},{audience:"invalid"},{cost_basis:"invalid"}])assert.throws(()=>participationPreferences(v));
    assert.deepEqual(preferenceLabels({audience:"women",min_age:20,max_age:35},false),["Women only","Ages 20–35"]);
});
