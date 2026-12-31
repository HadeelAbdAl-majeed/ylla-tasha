import test from "node:test";
import assert from "node:assert/strict";
import {financeText,financePaymentParams,recordScopeLabel} from "../src/utils/adminFinancePresentation.mjs";
test("payment parameters preserve existing filters while restricting added values",()=>{
    assert.deepEqual(financePaymentParams({page:2,status:"paid"},{record_scope:"sandbox",date_basis:"paid"},25),{page:2,status:"paid",per_page:25,record_scope:"sandbox",date_basis:"paid"});
    assert.deepEqual(financePaymentParams({page:1},{record_scope:"live",date_basis:"invalid"},100),{page:1,per_page:10});
});
test("unknown scope never indicates real bank transfer",()=>{
    assert.equal(recordScopeLabel("sandbox"),"Sandbox");
    assert.equal(recordScopeLabel("unverified"),"Unverified");
    assert.equal(recordScopeLabel(null),"Unverified");
    assert.equal(recordScopeLabel("live"),"Unverified");
});
test("financial labels distinguish sandbox and unverified records",()=>{
    assert.equal(financeText("ar","Sandbox"),"تجريبي");
    assert.equal(financeText("ar","Unverified"),"غير متحقق منه");
    assert.equal(financeText("en","Gross Payments"),"Gross Payments");
});
