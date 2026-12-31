import test from "node:test";
import assert from "node:assert/strict";
import {
    verificationText, verificationLabel, verificationBusinessName,
    verificationDate, verificationEligibility, latestRejection,
} from "../src/utils/ownerVerificationPresentation.js";
import {
    canSubmitVerification, maximumFileSize, validateVerificationDocument,
} from "../src/utils/ownerVerificationRules.js";

test("Eligibility guidance matches submission eligibility for all business states", () => {
    for (const status of ["draft", "active", "inactive", "suspended", "archived"]) {
        for (const verification_status of ["not_applied", "pending", "approved", "rejected", "suspended", "unknown"]) {
            const business = { status, verification_status };
            const ready = ["Ready to submit", "Ready to resubmit"].includes(verificationEligibility(business));
            assert.equal(ready, canSubmitVerification(business));
        }
    }
    assert.equal(verificationEligibility(null), "Not eligible");
    assert.equal(verificationEligibility({status:"active", verification_status:"pending"}), "Under admin review");
    assert.equal(verificationEligibility({status:"active", verification_status:"approved"}), "Already verified");
    assert.equal(verificationEligibility({status:"archived", verification_status:"rejected"}), "Business suspended or archived");
});

test("Rejection guidance uses newest rejected request for the chosen business only", () => {
    const records = [
        {id: 3, business_id: 7, status:"rejected", rejection_reason:"Old"},
        {id: 99, business_id: 8, status:"rejected", rejection_reason:"Another business"},
        {id: 9, business_id: 7, status:"rejected", rejection_reason:"New"},
        {id: 10, business_id: 7, status:"approved"},
    ];
    const business = {id: "7", status:"active", verification_status:"rejected"};
    assert.equal(latestRejection(records,business)?.rejection_reason,"New");
    assert.equal(latestRejection(records,{...business, verification_status:"pending"}),null);
    assert.equal(latestRejection(records,{...business, status:"suspended"}),null);
    assert.equal(latestRejection(records,{...business,id: 6}),null);
    assert.equal(latestRejection([],null),null);
});

test("Arabic translations and bilingual name fallback", () => {
    const business = {name_en:"Cafe",name_ar:"مقهى"};
    assert.equal(verificationBusinessName(business,false),"Cafe");
    assert.equal(verificationBusinessName(business,true),"مقهى");
    assert.equal(verificationBusinessName({name_en:"Cafe"},true),"Cafe");
    assert.equal(verificationBusinessName(null,true),"—");
    assert.equal(verificationLabel("not_applied",true),"لم يتم التقديم");
    assert.equal(verificationLabel("not_applied",false),"Not Applied");
    assert.equal(verificationText(true,"Unknown server response"),"Unknown server response");
});

test("Dates are formatted in Jordan and invalid dates are safe", () => {
    const value = "2026-12-25T22:30:00Z";
    assert.equal(verificationDate(value,false),new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Amman",dateStyle:"medium",timeStyle:"short"}).format(new Date(value)));
    assert.equal(verificationDate(value,true),new Intl.DateTimeFormat("ar-JO",{timeZone:"Asia/Amman",dateStyle:"medium",timeStyle:"short"}).format(new Date(value)));
    assert.equal(verificationDate("invalid",false),"—");
    assert.equal(verificationDate(null,true),"—");
});

test("File picker rejects missing extensions and invalid sizes, accepts the exact upload limit", () => {
    for (const name of ["pdf",".pdf","proof.pdf.exe","photo"]) {
        assert.notEqual(validateVerificationDocument({name,size:100}),"");
    }
    for (const size of [0,-1,NaN,Infinity,maximumFileSize+1]) {
        assert.notEqual(validateVerificationDocument({name:"proof.pdf",size}),"");
    }
    assert.equal(validateVerificationDocument({name:"proof.PDF",size:maximumFileSize}),"");
    assert.equal(validateVerificationDocument({name:"document.front.jpeg",size:1}),"");
    assert.notEqual(validateVerificationDocument(null),"");
});
