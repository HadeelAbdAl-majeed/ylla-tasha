import test from "node:test";
import assert from "node:assert/strict";
import { notificationCount, notificationId, notificationFilter, notificationPage, notificationPresentation, validateNotifications } from "./customerNotificationRules.mjs";
import { safeCustomerReturn } from "./customerAuthRules.mjs";
const id = "aabbccdd-1234-4321-abcd-123456789abc";
const item = { id, event: "booking_confirmed", subject_id: 7, read_at: null, created_at: "2026-12-25T10:00:00Z" };
const page = { items: [item], unread_count: 1, current_page: 1, last_page: 1, total: 1 };
test("notification response validates identifiers, dates, counts and duplicates", () => {
    assert.equal(validateNotifications(page), page);
    assert.equal(notificationId(id), true);
    assert.throws(() => validateNotifications({ ...page, items: [item,item] }));
    assert.throws(() => validateNotifications({ ...page, items: [{ ...item, created_at: "" }] }));
    assert.throws(() => validateNotifications({ ...page, unread_count: -1 }));
    assert.throws(() => notificationCount({ unread_count: "3" }));
    assert.equal(notificationPage(-1), 1);
    assert.equal(notificationPage("10001"), 10000);
    assert.equal(notificationFilter("unknown"), "all");
});
test("only approved internal account paths are constructed", () => {
    assert.equal(notificationPresentation(item, false).to, "/account/bookings/7");
    assert.equal(notificationPresentation({ ...item, event: "outing_request" }, false).to, "/account/outings/7");
    assert.equal(notificationPresentation({ ...item, event: "payment_sandbox_paid" }, false).to, "/account/payments?booking_id=7");
    assert.match(notificationPresentation({ ...item, event: "payment_sandbox_paid" }, false).description, /No real charge/);
    assert.equal(notificationPresentation({ ...item, event: "constructor", to: "https://evil.invalid" }, false).to, "/account");
    assert.equal(notificationPresentation({ ...item, subject_id: "//evil.invalid" }, false).to, "/account");
    assert.equal(notificationPresentation(item, true).title, "تم تأكيد الحجز");
    assert.equal(safeCustomerReturn("/account/notifications?filter=unread"), "/account/notifications?filter=unread");
    assert.equal(safeCustomerReturn("//evil.invalid/account/notifications"), "/explore");
});

test("guide request notifications route to the correct inbox, and outing decisions to sent requests", () => {
    for (const event of ["guide_request","guide_withdrawn"]) {
        assert.equal(notificationPresentation({...item,event},false).to, "/go-with-me?view=requests&direction=incoming");
    }
    for (const event of ["guide_accepted","guide_rejected"]) {
        assert.equal(notificationPresentation({...item,event},true).to, "/go-with-me?view=requests&direction=outgoing");
    }
    assert.equal(notificationPresentation({...item,event:"outing_accepted"},false).to,"/account/outings?tab=joined");
});
