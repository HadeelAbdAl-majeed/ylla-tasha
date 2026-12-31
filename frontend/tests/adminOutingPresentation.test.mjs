import test from "node:test";
import assert from "node:assert/strict";
import {makeOutingParams,outingFilterError,outingText} from "../src/utils/adminOutingPresentation.mjs";
test("trip filters are scoped to group outing records",()=>{
    assert.deepEqual(makeOutingParams("trips",{status:"open",search:" السلط ",location_id:"5",organizer_id:"8",language:"ar"},2,25),{page:2,per_page:25,status:"open",location_id:"5",organizer_id:"8",search:"السلط"});
    assert.ok(outingFilterError("trips",{organizer_id:"0"}));
});
test("plan filters never include prompts or customer identifiers",()=>{
    assert.deepEqual(makeOutingParams("ai-plans",{status:"generated",plan_type:"budget_challenge",language:"ar",location_id:"7",search:"secret",user_id:"9",organizer_id:"10",prompt:"secret"},1,50),{page:1,per_page:50,status:"generated",plan_type:"budget_challenge",language:"ar",location_id:"7"});
    assert.deepEqual(makeOutingParams("ai-plans",{status:"open",language:"de",location_id:"x"},1,100),{page:1,per_page:10});
});
test("plan status and trip cancellation use bilingual terminology",()=>{
    assert.equal(outingText("ar","Cancel Trip"),"إلغاء الطلعة");
    assert.equal(outingText("ar","Generated"),"تم الإنشاء");
    assert.equal(outingText("en","AI Plans"),"AI Plans");
});
