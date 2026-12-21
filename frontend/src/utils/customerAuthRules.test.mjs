import test from "node:test";
import assert from "node:assert/strict";
import { safeCustomerReturn, safeExploreContext, customerAuthPath, bookingResume, customerBookingReturn, customerPayload, validateCustomer, customerRequestError } from "./customerAuthRules.mjs";

test("return destination only allows actual public routes, not external or privileged URLs", () => {
    for (const bad of ["https://evil.test", "//evil.test", "/\\evil.test", "/admin/dashboard", "/owner/dashboard", "/experiences/0", "/experiences/9007199254740992", "/experiences/1/../2", "/login", "/%2f%2fevil.test", "/\nevil.test"]) assert.equal(safeCustomerReturn(bad), "/explore");
    assert.equal(safeCustomerReturn("/"), "/");
    assert.equal(safeCustomerReturn("/explore?date=2027-01-01"), "/explore?date=2027-01-01");
    assert.equal(safeCustomerReturn("/experiences/22?date=2027-01-01&slot=51&qty=2"), "/experiences/22?date=2027-01-01&slot=51&qty=2");
    assert.equal(safeExploreContext("/experiences/5"), "/explore");
});
test("authentication links preserve selected booking and allowlisted explore context", () => {
    const dest = customerBookingReturn(22, "2027-01-01", 51, 2);
    const link = new URL(customerAuthPath("register", dest, "/explore?date=2027-01-01"), "https://test.invalid");
    assert.equal(link.pathname, "/register");
    assert.equal(link.searchParams.get("returnTo"), "/experiences/22?date=2027-01-01&slot=51&qty=2");
    assert.equal(link.searchParams.get("explore"), "/explore?date=2027-01-01");
    assert.equal(bookingResume("2027-02-29", "51", 2), null);
    assert.equal(bookingResume("2027-01-01", "51", 1001), null);
    assert.equal(bookingResume("2027-01-01", "51", 1.5), null);
    assert.deepEqual(bookingResume("2027-01-01", "51", "2"), {date:"2027-01-01",slotId:"51",quantity:2});
});
test("auth payload contains only validated API fields and never trims passwords", () => {
    const input = { first_name: " Ali ", last_name: " Salem ", email: " a@example.com ", phone: "+962799000000", password: " testpass ", password_confirmation: " testpass ", role: "admin", owner_status:"approved", remember: true };
    const p = customerPayload(input,true,"ar");
    assert.equal(p.first_name,"Ali"); assert.equal(p.password," testpass ");
    assert.equal(p.preferred_language,"ar"); assert.equal(p.role,undefined); assert.equal(p.owner_status,undefined);
    assert.deepEqual(customerPayload(input,false,"en"), {email:"a@example.com",password:" testpass ",remember:true});
    assert.deepEqual(validateCustomer(input,true,"en"),{});
    assert.ok(validateCustomer({...input,password_confirmation:"different"},true,"en").password_confirmation);
    assert.ok(validateCustomer({...input,password:"🙂".repeat(20),password_confirmation:"🙂".repeat(20)},true,"en").password);
    assert.ok(validateCustomer({...input,phone:"-------"},true,"en").phone);
});
test("auth errors stay generic and localized", () => {
    assert.match(customerRequestError({response:{status:429}},false,"en"), /Too many/);
    assert.match(customerRequestError({response:{status:422,data:{errors:{email:["Too many login attempts."]}}}},false,"en"), /Too many/);
    assert.match(customerRequestError({response:{status:419}},false,"en"), /session expired/);
    assert.ok(!customerRequestError({response:{status:500,data:{message:"SQL secret"}}},true,"en").includes("SQL secret"));
});
