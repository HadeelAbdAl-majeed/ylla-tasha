import test from "node:test";
import assert from "node:assert/strict";

import {
    modules,
    label,
    readValue,
    badgeColor,
    actionOptions,
    validateAction,
    actionRequest,
    makeParams
} from "../src/utils/adminOperationsRules.js";

test("Seven record modules configured", () => {
    assert.equal(Object.keys(modules).length, 7);
});

for (const [kind, config] of Object.entries(modules)) {
    test(`${kind} uses an admin endpoint`, () => {
        assert.ok(config.endpoint.startsWith("/api/admin/"));
    });

    test(`${kind} has explicit visible fields`, () => {
        assert.ok(config.columns.length > 0);
    });
}

for (const kind of ["availability", "offers", "ai-plans", "ledger"]) {
    test(`${kind} is read only`, () => {
        assert.deepEqual(actionOptions(kind, {
            id: 1,
            status: "active"
        }), []);
    });
}

test("Published review can be hidden or removed", () => {
    assert.deepEqual(actionOptions("reviews", {
        id: 1,
        status: "published"
    }), ["hidden", "removed"]);
});

test("Hidden review can be restored", () => {
    assert.ok(actionOptions("reviews", {
        id: 1,
        status: "hidden"
    }).includes("published"));
});

test("Removed review cannot be restored", () => {
    assert.deepEqual(actionOptions("reviews", {
        id: 1,
        status: "removed"
    }), []);
});

for (const status of ["resolved", "dismissed"]) {
    test(`Closed report ${status} cannot be modified`, () => {
        assert.deepEqual(actionOptions("reports", {
            id: 1,
            status
        }), []);
    });
}

test("Pending report can enter review", () => {
    assert.ok(actionOptions("reports", {
        id: 1,
        status: "pending"
    }).includes("reviewing"));
});

const report = {
    id: 5,
    status: "reviewing"
};

test("Report resolution is required", () => {
    assert.notEqual(
        validateAction("reports", report, "resolved", "", true),
        ""
    );
});

test("Whitespace resolution rejected", () => {
    assert.notEqual(
        validateAction("reports", report, "dismissed", "   ", true),
        ""
    );
});

test("Oversized resolution rejected", () => {
    assert.notEqual(
        validateAction("reports", report, "resolved", "a".repeat(3001), true),
        ""
    );
});

test("Valid report resolution accepted", () => {
    assert.equal(
        validateAction("reports", report, "resolved", "Reviewed.", true),
        ""
    );
});

test("Confirmation required", () => {
    assert.notEqual(
        validateAction("reports", report, "resolved", "Reviewed.", false),
        ""
    );
});

test("Report payload contains only supported fields", () => {
    assert.deepEqual(
        actionRequest("reports", report, "resolved", " Reviewed. "),
        {
            url: "/api/admin/reports/5",
            payload: {
                status: "resolved",
                resolution: "Reviewed."
            }
        }
    );
});

for (const status of ["open", "full"]) {
    test(`${status} trip can be cancelled`, () => {
        assert.deepEqual(actionOptions("trips", {
            id: 1,
            status
        }), ["cancelled"]);
    });
}

for (const status of ["completed", "cancelled"]) {
    test(`${status} trip cannot be cancelled`, () => {
        assert.deepEqual(actionOptions("trips", {
            id: 1,
            status
        }), []);
    });
}

test("Trip cancellation endpoint", () => {
    assert.deepEqual(
        actionRequest("trips", {
            id: 2,
            status: "open"
        }, "cancelled", ""),
        {
            url: "/api/admin/trips/2/cancel",
            payload: {}
        }
    );
});

test("Review moderation endpoint", () => {
    assert.deepEqual(
        actionRequest("reviews", {
            id: 3,
            status: "published"
        }, "hidden", ""),
        {
            url: "/api/admin/reviews/3/status",
            payload: { status: "hidden" }
        }
    );
});

test("Unsupported mutation rejected", () => {
    assert.throws(() => actionRequest(
        "ledger",
        { id: 1, status: "available" },
        "reversed",
        ""
    ));
});

test("Invalid ID rejected", () => {
    assert.throws(() => actionRequest(
        "reviews",
        { id: "../1", status: "published" },
        "hidden",
        ""
    ));
});

test("Missing record has no actions", () => {
    assert.deepEqual(actionOptions("reviews", null), []);
});

test("Availability filters match API contract", () => {
    assert.deepEqual(makeParams("availability", {
        service_id: "12",
        status: "available"
    }, 2), {
        page: 2,
        service_id: "12",
        status: "available"
    });
});

test("Invalid record filters excluded", () => {
    assert.deepEqual(makeParams("ledger", {
        business_id: "-1",
        direction: "invalid",
        status: "unknown"
    }), { page: 1 });
});

test("AI plan type filter supported", () => {
    assert.deepEqual(makeParams("ai-plans", {
        plan_type: "budget_challenge"
    }), {
        page: 1,
        plan_type: "budget_challenge"
    });
});

test("Unsupported review filters excluded", () => {
    assert.deepEqual(makeParams("reviews", {
        status: "hidden",
        search: "test"
    }), { page: 1 });
});

test("Ledger direction filter supported", () => {
    assert.deepEqual(makeParams("ledger", {
        direction: "credit"
    }), {
        page: 1,
        direction: "credit"
    });
});

test("Unknown module rejected", () => {
    assert.throws(() => makeParams("unknown", {}));
});

test("Nested relation value", () => {
    assert.equal(readValue({
        service: { name_en: "Tour" }
    }, "service.name_en"), "Tour");
});

test("Missing relation handled safely", () => {
    assert.equal(readValue({
        service: null
    }, "service.name_en"), undefined);
});

test("Status labels formatted", () => {
    assert.equal(label("budget_challenge"), "Budget Challenge");
});

test("Published badge", () => {
    assert.equal(badgeColor("published"), "success");
});

test("Removed badge", () => {
    assert.equal(badgeColor("removed"), "danger");
});

test("Reviewing badge", () => {
    assert.equal(badgeColor("reviewing"), "warning");
});