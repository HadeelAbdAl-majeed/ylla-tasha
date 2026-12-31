import test from "node:test";
import assert from "node:assert/strict";
import { safeCount, normalizeAdminDashboard, adminLanguage, queueItems } from "../src/utils/adminDashboardRules.mjs";
test("distinguishes zero count from missing and invalid data", () => {
    for (const value of [null, undefined, "", false, -1, 1.2, NaN, "3.5", "1e3", {}]) assert.equal(safeCount(value), null);
    assert.equal(safeCount("0"), 0);
    assert.equal(safeCount(42), 42);
});
test("normalizes response and keeps unavailable counters unknown", () => {
    const d = normalizeAdminDashboard({ statistics:{total_users: "10",total_bookings:0}, action_queue:{reports:"2"}, booking_status:{confirmed:3,invalid:-1}, booking_activity:[{date:"2026-12-01",total:0},{date:"bad",total:5}],recent_bookings:[null,{id:1,booking_number:"A"}] });
    assert.equal(d.statistics.total_users,10);
    assert.equal(d.statistics.total_businesses,null);
    assert.equal(d.statistics.total_bookings,0);
    assert.deepEqual(d.action_queue,{verification_requests:null,withdrawals:null,reports:2});
    assert.deepEqual(d.booking_status,{confirmed:3});
    assert.equal(d.booking_activity.length,1);
    assert.equal(d.recent_bookings.length,1);
});
test("handles missing payload and confines language and navigation", () => {
    assert.equal(normalizeAdminDashboard(null).statistics.total_users,null);
    assert.equal(adminLanguage("ar"),"ar");
    assert.equal(adminLanguage("bad"),"en");
    assert.deepEqual(queueItems.map(item=>item.path),["/admin/verifications","/admin/withdrawals","/admin/reports"]);
});
