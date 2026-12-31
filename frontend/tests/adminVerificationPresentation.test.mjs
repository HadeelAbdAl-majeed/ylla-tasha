import test from "node:test";
import assert from "node:assert/strict";
import { verificationText } from "../src/utils/adminVerificationPresentation.mjs";
test("Admin verification labels and safe fallback", () => {
    assert.equal(verificationText("ar","Missing file"),"ملف مفقود");
    assert.equal(verificationText("ar","Approve"),"موافقة");
    assert.equal(verificationText("en","Approve"),"Approve");
    assert.equal(verificationText("ar","Unknown"),"Unknown");
});
