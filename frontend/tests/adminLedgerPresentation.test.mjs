import test from "node:test";
import assert from "node:assert/strict";
import { ledgerParams, ledgerScope, ledgerValidation, ledgerText } from "../src/utils/adminLedgerPresentation.mjs";
test("ledger records separate advertising from cash",()=>{
 assert.equal(ledgerScope({transaction_type:"advertising_credit"}),"advertising");
 assert.equal(ledgerScope({transaction_type:"adjustment"}),"cash");
 assert.equal(ledgerText("ar","Credit"),"دائن");
});
test("ledger validates Jordan calendar dates and IDs",()=>{
 assert.equal(ledgerValidation({date_from:"2027-02-29"}),"Enter valid dates in chronological order.");
 assert.equal(ledgerValidation({date_from:"2028-02-29",date_to:"2028-03-01"}),"");
 assert.ok(ledgerValidation({date_from:"2027-01-03",date_to:"2027-01-02"}));
 assert.ok(ledgerValidation({business_id:"0"}));
 assert.ok(ledgerValidation({currency:"USD1"}));
});
test("ledger permits only supported request fields and normalizes currency",()=>{
 const filters={scope:"advertising",direction:"credit",currency:"jod",business_id:"2",status:"invalid",unknown:"value"};
 assert.deepEqual(ledgerParams(filters,2,25),{page:2,per_page:25,scope:"advertising",direction:"credit",currency:"JOD",business_id:"2"});
 assert.equal(ledgerParams({},1,999).per_page,10);
});
