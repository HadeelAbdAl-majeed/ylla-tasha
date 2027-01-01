import test from "node:test";
import assert from "node:assert/strict";
import {makePlan,remaining,plannerDate} from "./plannerRules.mjs";
import {safeCustomerReturn} from "./customerAuthRules.mjs";
const now=Date.parse("2026-12-25T22:00Z");
const v={people:"2",day:"2026-12-27",start:"10:00",end:"18:00",prompt:"  café  ",location:"3",budget:"30"};
test("Jordan time and group budget",()=>{
 assert.equal(plannerDate(0,now),"2026-12-26");
 const body=makePlan(v,true,"ar",now);
 assert.equal(body.budget,"30");
 assert.equal(body.plan_type,"budget_challenge");
 assert.equal(body.participants_count,2);
 assert.equal(body.prompt,"café");
 assert.equal(Date.parse(body.starts_at),Date.parse("2026-12-27T07:00Z"));
 assert.equal(remaining({budget:"30.100",estimated_total:"29.999"}),0.101);
 assert.equal(remaining({budget:null}),null);
});
test("reject bad times, group size and amounts",()=>{
 for(const change of [{end:"09:00"},{people:51},{budget:""},{budget:"-1"},{budget:"0.0001"},{day:"2026-12-24"},{day:"2027-06-01"},{prompt:"  "}]){
 assert.equal(makePlan({...v,...change},true,"en",now),null);}
 assert.equal(makePlan({...v,budget:"0"},true,"ar",now).budget,"0");
 assert.equal(makePlan({...v,budget:""},false,"en",now).budget,null);
});
test("safe planner return",()=>{
 for(const path of ["/planner","/planner?mode=budget","/planner#plans"])assert.equal(safeCustomerReturn(path),path);
 assert.equal(safeCustomerReturn("//planner"),"/explore");
});

test("transport allowance works in both planning modes", async () => {
    const {budgetPreview,planBreakdown}=await import("./plannerRules.mjs");
    assert.deepEqual(budgetPreview("50","2","10"),{groupFils:50000,travelFils:10000,activityFils:40000,perPerson:25});
    assert.equal(budgetPreview("30","2","31"),null);
    assert.equal(makePlan({...v,travel:"31"},true,"en",now),null);
    assert.equal(makePlan({...v,travel:"5"},true,"en",now).transport_budget,"5");
    assert.equal(makePlan({...v,travel:"5"},false,"en",now).transport_budget,"5");
    assert.equal(makePlan({...v,travel:"31"},false,"en",now),null);
    assert.equal(makePlan({...v,travel:"-1"},false,"en",now),null);
    assert.equal(makePlan({...v,travel:"0.0001"},false,"en",now),null);
    assert.equal(makePlan({...v,budget:"",travel:"5"},false,"en",now).transport_budget,"5");
    assert.equal(makePlan({...v,budget:"",travel:"5"},false,"en",now).budget,null);
    assert.equal(makePlan({...v,budget:"0",travel:"0"},false,"en",now).transport_budget,"0");
    assert.equal(makePlan({...v,budget:"0",travel:"1"},false,"en",now),null);
    assert.equal(makePlan({...v,travel:""},false,"en",now).transport_budget,undefined);
    assert.deepEqual(planBreakdown({estimated_total:"45",budget:null,preferences_snapshot:{transport_budget_fils:10000,transport_estimate_provided:true}}),{total:45,activities:35,travel:10,balance:null,percent:null});
    assert.deepEqual(planBreakdown({estimated_total:"45",budget:"50",preferences_snapshot:{transport_budget_fils:10000,transport_estimate_provided:true}}),{total:45,activities:35,travel:10,balance:5,percent:90});
    assert.equal(planBreakdown({estimated_total:"0",budget:"0"}).percent,0);
    assert.equal(planBreakdown({estimated_total:"20",budget:"30"}).travel,null);
});
