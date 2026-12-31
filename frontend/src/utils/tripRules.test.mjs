import test from "node:test";
import assert from "node:assert/strict";
import { tripPayload, jordanInstant, tripDateInput, parseTripPage, tripFilter, tripSearch, myTripPath, tripPage, tripId, tripMoney } from "./tripRules.mjs";
import { safeCustomerReturn } from "./customerAuthRules.mjs";
const form={title:" Forest walk ",description:"Morning",meeting_point:"Square",location_id:"12",category_id:"",starts_at:"2027-01-09T10:30",ends_at:"2027-01-09T12:00",max_participants:"6",estimated_cost:"0.000",status:"full",organizer_id:9,business_id:1};
const now=new Date("2026-12-25T00:00:00Z");
test("Jordan time round trip is independent of browser timezone",()=>{
    assert.equal(jordanInstant(form.starts_at).toISOString(),"2027-01-09T07:30:00.000Z");
    assert.equal(tripDateInput("2027-01-08T21:00:00Z"),"2027-01-09T00:00");
    assert.equal(jordanInstant("2027-02-29T12:00"),null);
});
test("only permitted customer fields are submitted",()=>{
    const p=tripPayload(form,now);
    assert.equal(p.title,"Forest walk");assert.equal(p.category_id,null);assert.equal(p.max_participants,6);
    for(const key of ["status","organizer_id","business_id"]) assert.equal(key in p,false);
});
test("refuses invalid dates, capacity, input and price",()=>{
    for(const change of [{starts_at:form.ends_at},{ends_at:"2038-01-01T00:00"},{starts_at:"2026-01-01T00:00"},{title:"  "},{max_participants:101},{max_participants:0},{estimated_cost:"2.0001"},{location_id:"x"}]) assert.throws(()=>tripPayload({...form,...change},now));
    assert.equal(tripMoney("1e3"),false);assert.equal(tripId(-1),false);assert.equal(tripPage(10001),1);
});
test("zero budget survives links and account filters are bounded",()=>{
    const f=tripFilter(new URLSearchParams("q=coffee&budget=0&location_id=12&page=2"));
    assert.deepEqual(tripFilter(tripSearch(f)),f);
    assert.equal(myTripPath("joined",2),"/account/outings?tab=joined&page=2");
    assert.equal(myTripPath("admin",-1),"/account/outings");
});
test("after login only valid outing routes are permitted",()=>{
    for(const path of ["/outings","/outings/new","/outings/5","/outings/5/edit","/account/outings/12","/account/outings?tab=joined"])assert.equal(safeCustomerReturn(path),path);
    for(const path of ["/outings/0","/outings/1/edit/admin","/account/outings/0","//outings/new","/outings/../admin"])assert.equal(safeCustomerReturn(path),"/explore");
});
test("capacity, membership and pagination are checked",()=>{
    const trip={id:3,title:"Coffee",remaining_seats:0,max_participants:1,status:"full"};
    const page=item=>({success:true,data:{total:1,last_page:1,current_page:1,data:[item]}});
    assert.equal(parseTripPage(page(trip),"mine").items[0].remaining_seats,0);
    assert.throws(()=>parseTripPage(page({...trip,remaining_seats:2}),"browse"));
    assert.throws(()=>parseTripPage(page({id:1,status:"invalid",trip}),"joined"));
    assert.equal(parseTripPage(page({id:1,status:"pending",trip}),"joined").total,1);
});
