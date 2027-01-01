import test from "node:test";
import assert from "node:assert/strict";
import { profileAvatarUrl, mergeProfileAvatar } from "./profileAvatarRules.mjs";
const a = "avatars/" + "a".repeat(40) + ".webp";
const b = "avatars/" + "b".repeat(40) + ".png";
test("avatar URL uses the configured storage host and rejects unsafe paths", () => {
    assert.equal(profileAvatarUrl(a, "http://localhost:8000/"), "http://localhost:8000/storage/" + a);
    assert.equal(profileAvatarUrl(a), "/storage/" + a);
    for (const value of [null, "../avatar.png", "https://evil.invalid/avatar.jpg", "avatars/example.svg", "avatars/"+"a".repeat(40)+".svg"])
        assert.equal(profileAvatarUrl(value), null);
});
test("profile avatar is synced only for the same user, without changing role or identity", () => {
    const user = { id:7, role:"customer", status:"active", avatar:a };
    assert.deepEqual(mergeProfileAvatar(user, {id:7, avatar:b, role:"admin"}), {...user,avatar:b});
    assert.deepEqual(mergeProfileAvatar(user, {id:"7",avatar:null}), {...user,avatar:null});
    for (const profile of [{id:8, avatar:b}, {id:7}, {id:7,avatar:"https://evil.invalid/a.png"}, null])
        assert.equal(mergeProfileAvatar(user, profile), user);
    assert.equal(mergeProfileAvatar(null,{id:7,avatar:b}),null);
    assert.equal(mergeProfileAvatar(user,{id:7,avatar:a}),user);
});
