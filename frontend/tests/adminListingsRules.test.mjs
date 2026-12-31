import test from "node:test";
import assert from "node:assert/strict";
import { listingText, listingDeleteReason } from "../src/utils/adminListingsRules.mjs";
import { validCatalogCoordinates, catalogPageSize } from "../src/utils/adminCatalogRules.mjs";
test("listings translation and fallback", () => {
    assert.equal(listingText("ar","Business"),"النشاط");
    assert.equal(listingText("ar","Full Payment"),"دفع كامل");
    assert.equal(listingText("en","Business"),"Business");
    assert.equal(listingText("ar","Unknown value"),"Unknown value");
});
test("deletion requires explicit eligibility", () => {
    assert.equal(listingDeleteReason({has_related_activity:false}),"");
    assert.equal(listingDeleteReason({has_related_activity:true}),"Linked records exist");
    assert.equal(listingDeleteReason({}),"Deletion unavailable");
});
test("coordinate pair and page size", () => {
    assert.equal(validCatalogCoordinates(31,35),true);
    assert.equal(validCatalogCoordinates(31,""),false);
    assert.equal(catalogPageSize(50),50);
    assert.equal(catalogPageSize(100),10);
});
