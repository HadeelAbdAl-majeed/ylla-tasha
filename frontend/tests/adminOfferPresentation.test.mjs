import test from "node:test";
import assert from "node:assert/strict";
import {adminOfferText,adminOfferName,offerFilterError,makeAdminOfferParams,offerUsage} from "../src/utils/adminOfferPresentation.mjs";
test("offer labels and bilingual title fallback",()=>{
    assert.equal(adminOfferText("ar","Remaining Uses"),"الاستخدامات المتبقية");
    assert.equal(adminOfferText("en","Remaining Uses"),"Remaining Uses");
    assert.equal(adminOfferName({title_en:"Trip",title_ar:"رحلة"},"ar"),"رحلة");
    assert.equal(adminOfferName({title_en:"Trip"},"ar"),"Trip");
});
test("offer filters preserve period independently of stored status",()=>{
    assert.equal(offerFilterError({business_id:"0"}),"Enter a positive business ID.");
    assert.equal(offerFilterError({business_id:"12"}),"");
    assert.deepEqual(makeAdminOfferParams({search:" Tour ",status:"active",period:"ended"},1,25),{page:1,per_page:25,search:"Tour",status:"active",period:"ended"});
});
test("usage distinguishes unlimited, exhausted and unknown",()=>{
    assert.deepEqual(offerUsage({used_count:3,usage_limit:null,remaining_uses:null}),{used:3,limit:null,remaining:null,unlimited:true,exhausted:false});
    assert.deepEqual(offerUsage({used_count:2,usage_limit:2,remaining_uses:0}),{used:2,limit:2,remaining:0,unlimited:false,exhausted:true});
    assert.equal(offerUsage({}).exhausted,false);
    assert.equal(offerUsage({}).used,null);
});
