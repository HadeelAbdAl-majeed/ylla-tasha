import test from "node:test";
import assert from "node:assert/strict";
import { monetizationText,monetizationName,monetizationParams,subscriptionPeriods } from "../src/utils/adminMonetizationPresentation.mjs";
test("pagination preserves existing server filters and only allows known page sizes",()=>{
    assert.deepEqual(monetizationParams({page:2,status:"active",period:"current"},25),{page:2,status:"active",period:"current",per_page:25});
    assert.equal(monetizationParams({},100).per_page,10);
    assert.deepEqual(subscriptionPeriods,["current","scheduled","ended"]);
});
test("Arabic data falls back to English without inventing a translation",()=>{
    assert.equal(monetizationName({name_en:"Salt",name_ar:"السلط"},"ar"),"السلط");
    assert.equal(monetizationName({name_en:"Salt"},"ar"),"Salt");
    assert.equal(monetizationName(null,"ar"),"—");
});
test("moderation and pricing copy retain distinct meanings in Arabic",()=>{
    assert.equal(monetizationText("ar","Approve Advertisement"),"اعتماد الإعلان");
    assert.equal(monetizationText("ar","Edit Subscription Pricing"),"تعديل تسعير الباقة");
    assert.equal(monetizationText("en","Pending Review"),"Pending Review");
});
