import test from "node:test";
import assert from "node:assert/strict";

import {
    canAccessPortal,
    getUserPortal,
} from "../src/utils/authRules.js";

import {
    normalizeOwnerDashboard,
} from "../src/utils/ownerDashboardRules.js";

const admin = {
    role: "admin",
    status: "active",
};

const owner = {
    role: "customer",
    status: "active",
    owner_status: "approved",
};

const customer = {
    role: "customer",
    status: "active",
    owner_status: "not_applied",
};

test("Guest cannot access owner", () => {
    assert.equal(canAccessPortal(null, "owner"), false);
});

test("Guest cannot access admin", () => {
    assert.equal(canAccessPortal(null, "admin"), false);
});

test("Admin retains access", () => {
    assert.equal(canAccessPortal(admin, "admin"), true);
});

test("Admin cannot access owner", () => {
    assert.equal(canAccessPortal(admin, "owner"), false);
});

test("Approved owner can access owner", () => {
    assert.equal(canAccessPortal(owner, "owner"), true);
});

test("Owner cannot access admin", () => {
    assert.equal(canAccessPortal(owner, "admin"), false);
});

test("Customer cannot access owner", () => {
    assert.equal(canAccessPortal(customer, "owner"), false);
});

test("Owner retains customer access", () => {
    assert.equal(canAccessPortal(owner, "customer"), true);
});

for (const ownerStatus of [
    "pending",
    "rejected",
    "suspended",
    "not_applied",
]) {
    test(`${ownerStatus} owner is denied`, () => {
        assert.equal(
            canAccessPortal(
                { ...owner, owner_status: ownerStatus },
                "owner"
            ),
            false
        );
    });
}

for (const status of ["suspended", "banned"]) {
    test(`${status} owner is denied`, () => {
        assert.equal(
            canAccessPortal(
                { ...owner, status },
                "owner"
            ),
            false
        );
    });

    test(`${status} admin is denied`, () => {
        assert.equal(
            canAccessPortal(
                { ...admin, status },
                "admin"
            ),
            false
        );
    });
}

test("Admin portal identification", () => {
    assert.equal(getUserPortal(admin), "admin");
});

test("Owner portal identification", () => {
    assert.equal(getUserPortal(owner), "owner");
});

test("Customer portal identification", () => {
    assert.equal(getUserPortal(customer), "customer");
});

test("Guest portal identification", () => {
    assert.equal(getUserPortal(null), null);
});

test("Unknown portal is denied", () => {
    assert.equal(canAccessPortal(owner, "unknown"), false);
});

test("Dashboard maps real statistics", () => {
    const result = normalizeOwnerDashboard({
        statistics: {
            businesses: { total: 5, active: 3 },
            services: { total: 12 },
            bookings: { total: 20 },
        },
    });

    assert.equal(result.statistics.total_businesses, 5);
    assert.equal(result.statistics.active_businesses, 3);
    assert.equal(result.statistics.total_services, 12);
    assert.equal(result.statistics.total_bookings, 20);
});

test("Booking statuses preserve remaining records", () => {
    const result = normalizeOwnerDashboard({
        statistics: {
            bookings: {
                total: 10,
                confirmed: 3,
                completed: 2,
                cancelled: 1,
                pending_payment: 1,
            },
        },
    });

    assert.equal(result.booking_status.other, 3);
});

test("No invented daily activity", () => {
    assert.deepEqual(
        normalizeOwnerDashboard({}).booking_activity,
        []
    );
});

test("Missing statistics are not reported as zero", () => {
    assert.equal(
        normalizeOwnerDashboard({}).statistics.total_bookings,
        undefined
    );
});

test("Nested booking relations are mapped", () => {
    const result = normalizeOwnerDashboard({
        recent_bookings: [{
            id: 1,
            booking_number: "BK-001",
            quantity: 2,
            total_amount: "25.000",
            status: "confirmed",
            availability_slot: {
                service: {
                    name_en: "Tour",
                    business: {
                        name_en: "Travel Company",
                    },
                },
            },
        }],
    });

    assert.equal(
        result.recent_bookings[0].business,
        "Travel Company"
    );

    assert.equal(
        result.recent_bookings[0].service,
        "Tour"
    );

    assert.equal(result.recent_bookings[0].quantity, 2);
});

test("Missing booking relations are handled", () => {
    const result = normalizeOwnerDashboard({
        recent_bookings: [{ id: 1 }],
    });

    assert.equal(
        result.recent_bookings[0].service,
        undefined
    );
});

test("Invalid dates are handled", () => {
    const result = normalizeOwnerDashboard({
        recent_bookings: [{
            id: 1,
            created_at: "invalid",
        }],
    });

    assert.equal(result.recent_bookings[0].date, "—");
});