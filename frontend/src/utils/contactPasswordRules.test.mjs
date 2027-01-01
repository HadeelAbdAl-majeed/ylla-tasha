import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {emptyContactPasswords,isContactChange,validContactPassword,contactPasswordError} from "./contactPasswordRules.mjs";

test("contact passwords start blank, independently for each change",()=>{
    const fields=emptyContactPasswords();
    assert.deepEqual(fields,{"/email":"","/phone":""});
    fields["/email"]="TestPassword";
    assert.equal(fields["/phone"],"");
    assert.equal(emptyContactPasswords()["/email"],"");
    assert.ok(isContactChange("/email") && isContactChange("/phone"));
    assert.ok(!isContactChange("/password"));
});
test("require a fresh confirmation without trimming passwords",()=>{
    assert.equal(validContactPassword(""),false);
    assert.equal(validContactPassword(null),false);
    assert.equal(validContactPassword("  password  "),true);
    assert.equal(validContactPassword("🙂".repeat(18)),true);
    assert.equal(validContactPassword("🙂".repeat(19)),false);
    assert.equal(contactPasswordError({status:422,data:{errors:{current_password:["incorrect"]}}}),true);
    assert.equal(contactPasswordError({status:422,data:{errors:{email:["invalid"]}}}),false);
});
test("contact forms submit state, not autofilled DOM values, and clear after attempts",()=>{
    const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
    const page=read("../pages/public/CustomerSettings.jsx");
    const field=read("../components/public/settings/ContactPasswordField.jsx");
    assert.match(page,/payload\.current_password = contactPasswords\[suffix\]/);
    assert.match(page,/if \(contactChange\) clearContactPasswords\(\)/);
    assert.match(page,/autoComplete="off" onSubmit=\{e=>submit\(e,"patch","\/email"/);
    assert.match(page,/autoComplete="off" onSubmit=\{e=>submit\(e,"patch","\/phone"/);
    assert.match(field,/readOnly=\{!editable\}/);
    assert.match(field,/autoComplete="off"/);
    assert.match(field,/value=\{value\}/);
});
