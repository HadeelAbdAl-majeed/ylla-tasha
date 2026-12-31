import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { paymentId,paymentPage,paymentStatus,paymentPath,validPayment,validatePaymentPage,paymentAmount,paymentStatusLabel } from "./customerPaymentRules.mjs";
import { safeCustomerReturn } from "./customerAuthRules.mjs";

const refund = { id:3,payment_id:9,amount:"12.125",status:"refunded",refunded_at:"2026-12-25T10:00:00Z" };
const row = { id:9,booking_id:4,booking:{id:4,booking_number:"YT-DEMO-04"},currency:"JOD",amount:"23.125",
    payment_method:"card",is_sandbox:true,status:"partially_refunded",paid_at:"2026-12-24T10:00:00Z",refunds:[refund] };
const page = item => ({success:true,data:{data:[item],total:1,current_page:1,last_page:1}});
test("bounded positive IDs and URL filters with safe login return",()=>{
    for(const input of [0,-5,"2/3","2e3","9007199254740992",""]) assert.equal(paymentId(input),null);
    assert.equal(paymentPage(10001),1);
    assert.equal(paymentStatus("invalid"),"all");
    assert.equal(paymentPath("paid",2,4),"/account/payments?status=paid&booking_id=4&page=2");
    assert.equal(paymentPath("invalid",0,"bad"),"/account/payments");
    assert.equal(safeCustomerReturn(paymentPath("refunded",3,9)),paymentPath("refunded",3,9));
});
test("only valid booking payment records with matching refund identities are accepted",()=>{
    assert.equal(validPayment(row),true);
    for(const item of [{...row,booking_id:null},{...row,booking:{id:5,booking_number:"other"}},{...row,amount:"2.1234"},
        {...row,currency:"BAD!"},{...row,is_sandbox:undefined},{...row,status:"other"},{...row,refunds:[{...refund,payment_id:1}]},
        {...row,refunds:[{...refund,status:"paid"}]}]) assert.equal(validPayment(item),false);
    assert.equal(validPayment({...row,booking:null}),true);
});
test("reject mismatched server status, booking and pagination",()=>{
    assert.equal(validatePaymentPage(page(row),"all",4).total,1);
    assert.throws(()=>validatePaymentPage(page(row),"paid",4));
    assert.throws(()=>validatePaymentPage(page(row),"all",5));
    assert.throws(()=>validatePaymentPage({success:true,data:{data:[row],total:-1,current_page:1,last_page:1}},"all"));
});
test("JOD uses exact three decimals and historical currencies are not converted",()=>{
    assert.match(paymentAmount("23.125","JOD",false),/23\.125/);
    assert.match(paymentAmount("12.125","USD",false),/USD.*12\.125|12\.125.*USD/);
    assert.equal(paymentAmount("-2.000","JOD",false),"—");
    assert.notEqual(paymentStatusLabel("refunded",true),paymentStatusLabel("refunded",false));
});
test("payment history is registered and uses GET only, no direct financial mutation",()=>{
    const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
    assert.match(read("../App.jsx"),/path="account\/payments"/);
    assert.match(read("../pages/public/CustomerAccountPage.jsx"),/<CustomerPayments ar=\{ar\}/);
    assert.match(read("../pages/public/CustomerAccountPage.jsx"),/paymentPath\("all",1,booking.id\)/);
    const source=read("../services/customerPaymentService.js");
    assert.match(source,/api.get\("\/api\/customer\/payments"/);
    assert.doesNotMatch(source,/api\.(post|put|patch|delete)\(/);
});
