import test from "node:test";
import assert from "node:assert/strict";
import { actionText, actionParams } from "../src/utils/adminFinanceActionPresentation.mjs";
test("Finance action labels distinguish sandbox from real transfers",()=>{
    assert.equal(actionText("ar","Confirm Refund"),"تأكيد الاسترداد");
    assert.equal(actionText("ar","Confirm Settlement"),"تأكيد التسوية");
    assert.equal(actionText("ar","Complete Withdrawal"),"إكمال السحب");
    assert.match(actionText("ar","Recorded values are not proof of real bank transfers."),/لا تثبت/);
    assert.equal(actionText("en","Confirm Refund"),"Confirm Refund");
});
test("Finance queue filters retain status and page with allowed page sizes",()=>{
    const request={page:2,status:"pending",date_from:"2027-01-02"};
    assert.deepEqual(actionParams(request,"25"),{...request,per_page:25});
    assert.equal(actionParams(request,999).per_page,10);
    assert.equal(actionParams(request,50).per_page,50);
    assert.equal(request.per_page,undefined);
});
