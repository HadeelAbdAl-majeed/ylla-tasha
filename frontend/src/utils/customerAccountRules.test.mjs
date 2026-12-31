import test from "node:test";
import assert from "node:assert/strict";
import { safeCustomerReturn } from "./customerAuthRules.mjs";
import { accountFilter, accountPage, accountListPath, accountBookingPath, accountBookingStatus, accountPaymentPath, validateAccountPage, validateAccountDashboard } from "./customerAccountRules.mjs";
const booking={id:8,booking_number:"YT-C123",status:"pending_payment",display_status:"pending_payment",currency:"JOD",availability_slot_id:7,quantity:2,sandbox_payment_available:true,availability_slot:{service_id:6,starts_at:"2027-01-01T07:00:00Z"}};
test("customer return allows only explicit account routes",()=>{
    assert.equal(safeCustomerReturn("/account"),"/account");
    assert.equal(safeCustomerReturn("/account/bookings/8?filter=pending"),"/account/bookings/8?filter=pending");
    for(const value of ["/account/unknown","/account/bookings/0","/account/bookings/8/../../admin","/account/bookings/999999999999999999999","/admin/dashboard"]) assert.equal(safeCustomerReturn(value),"/explore");
});
test("pagination and filters cannot escape account routes",()=>{
    assert.equal(accountFilter("invalid"),"all");
    assert.equal(accountPage("-1"),1);
    assert.equal(accountPage("2"),2);
    assert.equal(accountListPath("upcoming",2),"/account/bookings?filter=upcoming&page=2");
    assert.equal(accountBookingPath(8,"pending",2),"/account/bookings/8?filter=pending&page=2");
    assert.equal(accountBookingPath("//evil", "all",1),"/account/bookings");
});
test("dashboard requires server counts and valid records",()=>{
    const data={summary:{upcoming:0,pending:1,completed:0},upcoming:[],pending:[booking],recent:[]};
    assert.deepEqual(validateAccountDashboard({dashboard:data}),data);
    assert.throws(()=>validateAccountDashboard({dashboard:{...data,summary:{}}}));
    assert.throws(()=>validateAccountDashboard({dashboard:{...data,pending:[{}]}}));
    assert.equal(validateAccountPage({data:{data:[booking],total:1,last_page:1,current_page:1}}).total,1);
    assert.throws(()=>validateAccountPage({data:{data:[{}],total:1,last_page:1,current_page:1}}));
});
test("expired pending records cannot resume payment",()=>{
    assert.equal(accountPaymentPath(booking),"/experiences/6?date=2027-01-01&slot=7&qty=2&checkout=1&booking=8");
    assert.equal(accountBookingStatus({...booking,display_status:"expired"}),"expired");
    assert.equal(accountPaymentPath({...booking,display_status:"expired"}),null);
    assert.equal(accountPaymentPath({...booking,sandbox_payment_available:false}),null);
    assert.equal(accountPaymentPath({...booking,availability_slot:null}),null);
});
