import test from "node:test";
import assert from "node:assert/strict";
import {bookingText,slotFilterError,makeSlotParams,capacityDisplay} from "../src/utils/adminBookingPresentation.mjs";
import {getBookingDetailSections} from "../src/utils/bookingRules.js";
test("booking labels bilingual",()=>{
    assert.equal(bookingText("ar","Remaining Capacity"),"السعة المتبقية");
    assert.equal(bookingText("en","Remaining Capacity"),"Remaining Capacity");
});
test("slot filters and capacity values",()=>{
    assert.notEqual(slotFilterError({service_id:"0"}),"");
    assert.notEqual(slotFilterError({date_from:"2026-12-30",date_to:"2026-12-29"}),"");
    assert.equal(slotFilterError({service_id:"12",date_from:"2026-12-29",date_to:"2026-12-29"}),"");
    assert.deepEqual(makeSlotParams({search:" Tour ",status:"available"},1,25),{page:1,per_page:25,search:"Tour",status:"available"});
    assert.equal(capacityDisplay(0),"0");assert.equal(capacityDisplay(null),"—");assert.equal(capacityDisplay(-1),"—");
});
test("booking detail prefers localized service name",()=>{
    const sections=getBookingDetailSections({availability_slot:{service:{name_en:"Tour",name_ar:"جولة"}}},"ar");
    assert.equal(sections[2].fields.find(field=>field[0]==="Service")[1],"جولة");
});
