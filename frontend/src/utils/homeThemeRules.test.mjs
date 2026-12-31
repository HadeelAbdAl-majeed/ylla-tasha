import { test } from "node:test";
import assert from "node:assert/strict";
import { homeShortcuts, categoryTarget, homeDestinationTarget, homeLocationLabels, governorateLocations, governorateLocationId } from "./homeThemeRules.mjs";

test("home shortcuts use actual active category identifiers, not guessed ids", () => {
    assert.deepEqual(homeShortcuts([{id: 41,slug:"cafes"},{id: 99,slug:"restaurants"},{id:"bad",slug:"entertainment"}]).map(c=>[c.key,c.id]), [["restaurants","99"],["cafes","41"]]);
    assert.deepEqual(homeShortcuts([]), []);
});
test("category choice links to explore using the existing rules", () => {
    assert.equal(categoryTarget(15), "/explore?category_id=15");
    assert.equal(categoryTarget("invalid"), "/explore");
});
test("destination link uses matching location or safe text search", () => {
    const d = {en:{name:"Amman"},ar:{name:"عمان"}};
    assert.equal(homeDestinationTarget(d,[{id:8,name_en:"Amman"}]),"/explore?location_id=8");
    assert.equal(homeDestinationTarget(d,[]),"/explore?q=Amman");
});

test("duplicate governorate and city options show their actual location types", () => {
    const items = [
        {id:1,name_en:"Jordan",name_ar:"الأردن",type:"country"},
        {id:2,name_en:"Amman",name_ar:"عمان",type:"governorate",parent_id:1},
        {id:3,name_en:"Amman",name_ar:"عمان",type:"city",parent_id:2},
        {id:4,name_en:"Salt",name_ar:"السلط",type:"city"}
    ];
    const en = homeLocationLabels(items);
    assert.equal(en.get("2"),"Amman — Governorate · Jordan");
    assert.equal(en.get("3"),"Amman — City");
    assert.equal(en.get("4"),"Salt");
    assert.equal(homeLocationLabels(items,"ar").get("3"),"عمان — مدينة");
});

test("public location choices list governorates only, and older area links resolve to their governorate", () => {
    const locations = [
        {id:1,type:"country",name_en:"Jordan"},
        {id:2,type:"governorate",name_en:"Amman",parent_id:1},
        {id:3,type:"city",name_en:"Amman",parent_id:2},
        {id:4,type:"area",name_en:"Neighbourhood",parent_id:3},
        {id:5,type:"governorate",name_en:"Ajloun",parent_id:1},
        {id:6,type:"area",parent_id:7},
        {id:7,type:"area",parent_id:6}
    ];
    assert.deepEqual(governorateLocations(locations).map(x=>x.id),[5,2]);
    assert.equal(governorateLocationId(locations,4),"2");
    assert.equal(governorateLocationId(locations,5),"5");
    assert.equal(governorateLocationId(locations,1),"");
    assert.equal(governorateLocationId(locations,999),"");
    assert.equal(governorateLocationId(locations,6),"");
});
