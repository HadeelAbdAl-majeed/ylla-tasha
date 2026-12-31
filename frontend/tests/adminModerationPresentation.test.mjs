import test from "node:test";
import assert from "node:assert/strict";
import { makeModerationParams, moderationFilterError, moderationText } from "../src/utils/adminModerationPresentation.mjs";
test("review filters retain only supported server parameters",()=>{
    assert.deepEqual(makeModerationParams("reviews",{search:" تجربة ",status:"hidden",rating:"4",business_id:"23",user_id:"0",reportable_type:"user"},2,25),{page:2,per_page:25,search:"تجربة",status:"hidden",rating:"4",business_id:"23"});
    assert.ok(moderationFilterError("reviews",{business_id:"-1"}));
    assert.equal(moderationFilterError("reviews",{business_id:"123"}),"");
});
test("report filters preserve target type and reject unsupported values",()=>{
    assert.deepEqual(makeModerationParams("reports",{status:"resolved",reportable_type:"review",reportable_id:"42",reporter_id:"5",rating:"3"},1,50),{page:1,per_page:50,status:"resolved",reporter_id:"5",reportable_id:"42",reportable_type:"review"});
    assert.deepEqual(makeModerationParams("reports",{status:"hidden",reportable_type:"service",reporter_id:"abc"},1,100),{page:1,per_page:10});
});
test("moderation terminology is bilingual",()=>{
    assert.equal(moderationText("ar","Removed"),"مزال");
    assert.equal(moderationText("en","Resolved"),"Resolved");
});
