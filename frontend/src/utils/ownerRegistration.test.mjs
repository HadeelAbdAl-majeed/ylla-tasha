import test from "node:test";
import assert from "node:assert/strict";
import { canApprove } from "./verificationRules.js";
import { validateVerificationDocument } from "./ownerVerificationRules.js";

test("owner approval needs both private documents, while business verification is unchanged", () => {
    const identity = { document_type: "identity", file_available: true };
    const registration = { document_type: "business_registration", file_available: true };
    const owner = { status: "pending", type: "owner" };
    assert.equal(canApprove({...owner, documents:[identity]}), false);
    assert.equal(canApprove({...owner, documents:[registration]}), false);
    assert.equal(canApprove({...owner, documents:[identity, {...registration, file_available:false}]}), false);
    assert.equal(canApprove({...owner, documents:[identity, registration]}), true);
    assert.equal(canApprove({status:"pending", type:"business", documents:[registration]}), true);
});

test("each required upload must be nonempty, allowed and at most 5 MiB", () => {
    for (const name of ["identity.pdf", "registration.PNG"]) {
        assert.equal(validateVerificationDocument({name, size:5*1024*1024}), "");
        assert.notEqual(validateVerificationDocument({name, size:5*1024*1024+1}), "");
        assert.notEqual(validateVerificationDocument({name, size:0}), "");
    }
    assert.notEqual(validateVerificationDocument({name:"registration.exe",size:100}), "");
    assert.notEqual(validateVerificationDocument(null), "");
});
