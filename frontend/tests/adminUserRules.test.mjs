import test from "node:test";
import assert from "node:assert/strict";
import { normalizeAdminUserPageSize, adminUserDeleteReason, adminUserLabel, adminUserPayload, validateAdminUserPassword } from "../src/utils/adminUserRules.mjs";
test("page sizes are bounded", () => {
    for (const raw of [10,25,50,"25"]) assert.ok([10,25,50].includes(normalizeAdminUserPageSize(raw)));
    for (const raw of [1000,0,null,undefined,"abc"]) assert.equal(normalizeAdminUserPageSize(raw),10);
});
test("deletion requires an explicit negative business record result and a customer", () => {
    assert.equal(adminUserDeleteReason({role:"admin",has_business_records:false}),"protected");
    assert.equal(adminUserDeleteReason({role:"customer",has_business_records:true}),"business");
    assert.equal(adminUserDeleteReason({role:"customer"}),"unknown");
    assert.equal(adminUserDeleteReason({role:"customer",has_business_records:false}),"");
});
test("payload cannot grant admin or owner roles and supports optional password update", () => {
    const raw={first_name:"A",last_name:"B",email:"a@example.test",phone:"123",status:"active",preferred_language:"ar",role:"admin",owner_status:"approved",password:""};
    const payload=adminUserPayload(raw,true);
    assert.ok(!Object.hasOwn(payload,"role"));
    assert.ok(!Object.hasOwn(payload,"owner_status"));
    assert.ok(!Object.hasOwn(payload,"password"));
    assert.equal(adminUserPayload({...raw,password:"abcdefgh"},true).password,"abcdefgh");
});
test("password length respects bcrypt byte limit and language labels", () => {
    assert.equal(validateAdminUserPassword(""),false);
    assert.equal(validateAdminUserPassword("",true),true);
    assert.equal(validateAdminUserPassword("abcdefgh"),true);
    assert.equal(validateAdminUserPassword("أ".repeat(37)),false);
    assert.equal(validateAdminUserPassword("أ".repeat(36)),true);
    assert.equal(adminUserLabel("approved","ar"),"معتمد");
});
