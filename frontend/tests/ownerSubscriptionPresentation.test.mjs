import test from "node:test";
import assert from "node:assert/strict";
import {validPlan,planComparison,subscriptionPeriodState,subscriptionBlockReason,getPlanName,formatMoney,formatSubscriptionDate,makeSubscriptionPayload} from "../src/utils/ownerSubscriptionRules.js";
import {subscriptionText,subscriptionName} from "../src/utils/ownerSubscriptionPresentation.js";

const basic={id:1,is_active:true,name_en:"Basic",name_ar:"أساسية",monthly_price:"0.000",commission_rate:"10.00",features:{basic_reports:true,report_export:false}};
const pro={id:2,is_active:true,name_en:"Pro",monthly_price:"15.000",commission_rate:"7.00",features:{basic_reports:true,report_export:true,priority_support:true}};
const business={id:1,type:"commercial",status:"active",verification_status:"approved"};
const now=Date.parse("2027-01-01T00:00:00Z");

test("Plan comparison uses only actual valid plans and explicit feature flags",()=>{
    const result=planComparison([basic,pro,{...basic,id:3,is_active:false},{...basic,id:4,monthly_price:""}]);
    assert.deepEqual(result.plans.map(p=>p.id),[1,2]);
    assert.deepEqual(result.rows.find(r=>r.key==="basic_reports").values,[true,true]);
    assert.deepEqual(result.rows.find(r=>r.key==="report_export").values,[false,true]);
    assert.deepEqual(result.rows.find(r=>r.key==="priority_support").values,[null,true]);
    assert.deepEqual(planComparison([]),{plans:[],rows:[]});
});

test("Reject empty, malformed, inactive and invalid plan pricing; zero remains valid",()=>{
    assert.equal(validPlan(basic),true);
    for(const changes of [{id:0},{id:"bad"},{is_active:"false"},{monthly_price:" "},{monthly_price:false},{commission_rate:""},{commission_rate:Infinity}]) assert.equal(validPlan({...basic,...changes}),false);
    assert.equal(formatMoney(""),"-");
    assert.equal(formatMoney(false),"-");
});

test("Subscription time window has inclusive start and exclusive expiration",()=>{
    const record={status:"active",starts_at:"2027-01-01T00:00:00Z",ends_at:"2027-02-01T00:00:00Z"};
    const end=Date.parse(record.ends_at);
    assert.equal(subscriptionPeriodState(record,now-1),"not_started");
    assert.equal(subscriptionPeriodState(record,now),"current");
    assert.equal(subscriptionPeriodState(record,end-1),"current");
    assert.equal(subscriptionPeriodState(record,end),"ended");
    assert.equal(subscriptionPeriodState({...record,status:"cancelled"},now),"not_active");
    assert.equal(subscriptionPeriodState({...record,ends_at:null},now),"unknown");
    assert.equal(subscriptionPeriodState({...record,ends_at:record.starts_at},now),"unknown");
});

test("Paid periods remain blocked, free replacement and safe request payload preserved",()=>{
    assert.notEqual(subscriptionBlockReason(business,{price:"15.000",subscription_plan_id:2},basic),"");
    assert.equal(subscriptionBlockReason(business,{price:"0.000",subscription_plan_id:1},pro),"");
    const id="12345678-1234-4234-8234-123456789abc";
    assert.deepEqual(makeSubscriptionPayload(2,id),{plan_id:2,request_id:id});
    assert.deepEqual(makeSubscriptionPayload(2,id),makeSubscriptionPayload(2,id));
});

test("Bilingual plan names, historical relation preference, and local date/currency",()=>{
    assert.equal(getPlanName({subscription_plan_id:1},[basic],true),"أساسية");
    assert.equal(getPlanName({subscription_plan_id:1,subscription_plan:{name_en:"Saved"}},[basic],true),"Saved");
    assert.equal(getPlanName({subscription_plan_id:99},[],true),"باقة #99");
    assert.equal(subscriptionName("Pro","",true),"Pro");
    assert.equal(subscriptionText(true,"Compare plans"),"مقارنة الباقات");
    assert.equal(subscriptionText(false,"Compare plans"),"Compare plans");
    const date="2027-01-01T22:30:00Z";
    assert.equal(formatSubscriptionDate(date,true),new Intl.DateTimeFormat("ar-JO",{timeZone:"Asia/Amman",dateStyle:"medium",timeStyle:"short"}).format(new Date(date)));
    assert.equal(formatMoney(15,true),new Intl.NumberFormat("ar-JO",{style:"currency",currency:"JOD",minimumFractionDigits:3,maximumFractionDigits:3}).format(15));
});
