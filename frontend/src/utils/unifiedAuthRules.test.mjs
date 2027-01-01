import test from "node:test";
import assert from "node:assert/strict";
import { ownerIntentReturn, selectedAuthIntent, customerDestination, sharedAuthPath, googleAuthReturn, authenticatedDestination } from "./unifiedAuthRules.mjs";

test("authenticated owner intent never grants permissions", () => {
    const user = {role:"customer", status:"active"};
    assert.equal(authenticatedDestination({...user,owner_status:"approved"},"owner","/explore"),"/owner/dashboard");
    for (const owner_status of ["not_applied","pending","rejected","suspended",undefined]) {
        assert.equal(authenticatedDestination({...user,owner_status},"owner","/explore"),"/account/owner-application");
    }
    assert.equal(authenticatedDestination({...user,role:"admin",owner_status:"approved"},"owner","/explore"),null);
    assert.equal(authenticatedDestination({...user,status:"suspended",owner_status:"approved"},"owner","/explore"),null);
    assert.equal(authenticatedDestination(null,"owner","/explore"),null);
    assert.equal(authenticatedDestination({...user,owner_status:"approved"},"customer","/experiences/4?date=2027-01-02"),"/experiences/4?date=2027-01-02");
});
test("Google round trip preserves owner login intent but registration is customer-only", () => {
    assert.equal(selectedAuthIntent(null,ownerIntentReturn),"owner");
    assert.equal(selectedAuthIntent("owner",ownerIntentReturn,"register"),"customer");
    assert.equal(selectedAuthIntent(null,ownerIntentReturn,"register"),"customer");
    assert.equal(selectedAuthIntent("owner","/explore","register"),"customer");
    const registrationIntent = selectedAuthIntent("owner",ownerIntentReturn,"register");
    assert.equal(googleAuthReturn(registrationIntent,customerDestination(ownerIntentReturn)),"/explore");
    const ownerLogin = new URL(sharedAuthPath("login","/explore",null,"owner"),"https://example.test");
    assert.equal(ownerLogin.pathname,"/login");
    assert.equal(ownerLogin.searchParams.get("portal"),"owner");
    assert.equal(selectedAuthIntent("customer",ownerIntentReturn),"customer");
    assert.equal(selectedAuthIntent("admin","/owner/dashboard"),"customer");
    assert.equal(googleAuthReturn("owner","/experiences/12"),ownerIntentReturn);
    assert.equal(googleAuthReturn("customer","//evil.invalid"),"/explore");
    assert.equal(customerDestination(ownerIntentReturn),"/explore");
    const link = new URL(sharedAuthPath("register","/experiences/12","/explore?category=1","owner"),"https://example.test");
    assert.equal(link.pathname,"/register");
    assert.equal(link.searchParams.get("portal"),null);
    assert.equal(link.searchParams.get("returnTo"),"/experiences/12");
    assert.equal(link.searchParams.get("explore"),"/explore?category=1");
    assert.equal(authenticatedDestination({role:"customer",status:"active"},"customer","https://evil.invalid"),"/explore");
});
