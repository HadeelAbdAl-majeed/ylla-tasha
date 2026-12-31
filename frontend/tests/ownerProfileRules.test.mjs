import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isOwnerProfile, safeAvatarPath, normalizeProfilePhone, validCalendarDate, validateProfileAction, makeProfilePayload, validAvatarFile, profileActions } from "../src/utils/ownerProfileRules.mjs";

const owner = { id: 12, role: "customer", status: "active", owner_status: "approved" };

test("Owner profile requires active approved customer account and valid identity", () => {
    assert.equal(isOwnerProfile(owner), true);
    for (const other of [{ role: "admin" }, { status: "suspended" }, { owner_status: "pending" }, { id: "0" }, { id: "abc" }]) {
        assert.equal(isOwnerProfile({ ...owner, ...other }), false);
    }
});
test("Profile payload ignores all guarded fields", () => {
    assert.deepEqual(makeProfilePayload("personal", { first_name: " Hadeel ", last_name: "Test ", date_of_birth: "", bio: "", role: "admin", owner_status: "approved", id: 3, email: "x@test.com" }),
        { first_name: "Hadeel", last_name: "Test", date_of_birth: null, bio: null });
});
test("Profile names and bio validate Unicode lengths", () => {
    assert.equal(validateProfileAction("personal", { first_name: "هديل", last_name: "تجربة", bio: "🙂".repeat(1000) }), "");
    assert.equal(validateProfileAction("personal", { first_name: " ", last_name: "Test" }), "name");
    assert.equal(validateProfileAction("personal", { first_name: "a".repeat(101), last_name: "Test" }), "name");
    assert.equal(validateProfileAction("personal", { first_name: "Test", last_name: "Test", bio: "x".repeat(1001) }), "bio");
});
test("Date parsing rejects normalized invalid dates", () => {
    assert.equal(validCalendarDate("2024-02-29"), true);
    assert.equal(validCalendarDate("2025-02-29"), false);
    assert.equal(validCalendarDate("2025-04-31"), false);
    assert.equal(validCalendarDate("2025-1-01"), false);
});
test("Avatar paths cannot escape storage or use external URL", () => {
    const path = "avatars/" + "a".repeat(40) + ".webp";
    assert.equal(safeAvatarPath(path), path);
    for (const value of ["https://test.com/avatar.png", "avatars/../x.png", path + "?a=1", path.replace(".webp", ".svg"), null]) assert.equal(safeAvatarPath(value), null);
});
test("Avatar supports only allowed MIME and size", () => {
    assert.equal(validAvatarFile({ size: 2 * 1024 * 1024, type: "image/png" }), true);
    for (const file of [{ size: 0, type: "image/png" }, { size: 2 * 1024 * 1024 + 1, type: "image/webp" }, { size: 100, type: "image/svg+xml" }]) assert.equal(validAvatarFile(file), false);
});
test("Phone normalization accepts Arabic digits without silently removing separators", () => {
    assert.equal(normalizeProfilePhone("+٩٦٢٧٩١٢٣٤٥٦٧"), "+962791234567");
    assert.equal(normalizeProfilePhone("+۹۶۲۷۹۱۲۳۴۵۶۷"), "+962791234567");
    assert.deepEqual(makeProfilePayload("phone", { phone: "+٩٦٢٧٩١٢٣٤٥٦٧", current_password: "password", verified: true }), { phone: "+962791234567", current_password: "password" });
    assert.equal(validateProfileAction("phone", { phone: "079-1234567", current_password: "password" }), "phone");
});
test("Email and phone mutations require current password", () => {
    assert.equal(validateProfileAction("email", { email: "owner@example.com" }), "currentPassword");
    assert.equal(validateProfileAction("phone", { phone: "+962791234567" }), "currentPassword");
    assert.equal(validateProfileAction("email", { email: "invalid", current_password: "abc" }), "email");
    assert.deepEqual(makeProfilePayload("email", { email: "  owner@example.com ", current_password: "abc", email_verified_at: "fake" }), { email: "owner@example.com", current_password: "abc" });
});
test("Password rules reject same, mismatch and excess UTF-8 bytes", () => {
    assert.equal(validateProfileAction("password", { current_password: "password", password: "password", password_confirmation: "password" }), "passwordDifferent");
    assert.equal(validateProfileAction("password", { current_password: "password", password: "password1", password_confirmation: "password2" }), "passwordMatch");
    const long = "🙂".repeat(19);
    assert.equal(validateProfileAction("password", { current_password: "password", password: long, password_confirmation: long }), "passwordLength");
    assert.equal(validateProfileAction("password", { current_password: "password", password: "goodpass", password_confirmation: "goodpass" }), "");
});
test("Only supported preferences are accepted and no account deletion endpoint is included", () => {
    assert.deepEqual(makeProfilePayload("preferences", { preferred_language: "ar", role: "admin" }), { preferred_language: "ar" });
    assert.throws(() => makeProfilePayload("preferences", { preferred_language: "fr" }));
    assert.throws(() => makeProfilePayload("deleteAccount", {}));
    assert.equal(profileActions.removeAvatar.path, "/avatar");
});
test("New route lives in owner protected group, other portals remain separate", () => {
    const app = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
    const ownerGroup = app.split('<Route element={<ProtectedRoute portal="owner" />}>')[1].split('<Route element={<ProtectedRoute portal="admin" />}>')[0];
    assert.match(ownerGroup, /path="profile" element=\{<OwnerProfile \/>\}/);
    assert.match(app, /path="account\/settings"/);
    assert.match(app, /path="\/register"/);
    assert.equal((app.match(/<OwnerProfile \/>/g) || []).length, 1);
});
