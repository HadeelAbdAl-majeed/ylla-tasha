import test from "node:test";
import assert from "node:assert/strict";

import {
    canSubmitVerification,
    validateVerification,
    maximumFileSize,
    verificationStatistics,
    filterVerifications,
    paginateVerifications,
} from "../src/utils/ownerVerificationRules.js";

const business = {
    status: "draft",
    verification_status: "not_applied",
};

const validForm = {
    document_type: "business_registration",
    document: {
        name: "registration.pdf",
        size: 1024,
    },
    notes: "",
};

test("New business can request verification", () => {
    assert.equal(canSubmitVerification(business), true);
});

test("Rejected business can reapply", () => {
    assert.equal(canSubmitVerification({
        ...business,
        verification_status: "rejected",
    }), true);
});

for (const status of ["pending", "approved", "suspended"]) {
    test(`${status} verification cannot reapply`, () => {
        assert.equal(canSubmitVerification({
            ...business,
            verification_status: status,
        }), false);
    });
}

for (const status of ["suspended", "archived"]) {
    test(`${status} business cannot apply`, () => {
        assert.equal(canSubmitVerification({
            ...business,
            status,
        }), false);
    });
}

test("Missing business is not eligible", () => {
    assert.equal(canSubmitVerification(null), false);
});

test("Valid document is accepted", () => {
    assert.equal(validateVerification(validForm), "");
});

test("Invalid document type is rejected", () => {
    assert.notEqual(validateVerification({
        ...validForm,
        document_type: "invalid",
    }), "");
});

test("Missing document is rejected", () => {
    assert.notEqual(validateVerification({
        ...validForm,
        document: null,
    }), "");
});

for (const extension of ["pdf", "jpg", "jpeg", "png", "PDF"]) {
    test(`${extension} extension is accepted`, () => {
        assert.equal(validateVerification({
            ...validForm,
            document: {
                name: `document.${extension}`,
                size: 100,
            },
        }), "");
    });
}

for (const extension of ["exe", "zip", "svg", "php"]) {
    test(`${extension} extension is rejected`, () => {
        assert.notEqual(validateVerification({
            ...validForm,
            document: {
                name: `document.${extension}`,
                size: 100,
            },
        }), "");
    });
}

test("Maximum file size is accepted", () => {
    assert.equal(validateVerification({
        ...validForm,
        document: {
            name: "document.pdf",
            size: maximumFileSize,
        },
    }), "");
});

test("Oversized file is rejected", () => {
    assert.notEqual(validateVerification({
        ...validForm,
        document: {
            name: "document.pdf",
            size: maximumFileSize + 1,
        },
    }), "");
});

test("Empty document is rejected", () => {
    assert.notEqual(validateVerification({
        ...validForm,
        document: {
            name: "document.pdf",
            size: 0,
        },
    }), "");
});

test("Maximum notes length is accepted", () => {
    assert.equal(validateVerification({
        ...validForm,
        notes: "a".repeat(5000),
    }), "");
});

test("Excessive notes are rejected", () => {
    assert.notEqual(validateVerification({
        ...validForm,
        notes: "a".repeat(5001),
    }), "");
});

const records = [
    {
        id: 1,
        business_id: 10,
        status: "pending",
        business: { name_en: "Petra Hotel" },
    },
    {
        id: 2,
        business_id: 20,
        status: "approved",
        business: { name_en: "Amman Cafe" },
    },
    {
        id: 3,
        business_id: 10,
        status: "rejected",
        business: { name_en: "Petra Hotel" },
    },
];

test("Statistics count all request statuses", () => {
    assert.deepEqual(verificationStatistics(records), {
        total: 3,
        pending: 1,
        approved: 1,
        rejected: 1,
    });
});

test("Empty statistics are zero", () => {
    assert.deepEqual(verificationStatistics([]), {
        total: 0,
        pending: 0,
        approved: 0,
        rejected: 0,
    });
});

test("Search matches business name", () => {
    assert.equal(filterVerifications(records, {
        search: "PETRA",
    }).length, 2);
});

test("Search matches request ID", () => {
    assert.equal(filterVerifications(records, {
        search: "2",
    }).length, 1);
});

test("Filter matches selected business", () => {
    assert.equal(filterVerifications(records, {
        business_id: "10",
    }).length, 2);
});

test("Filter matches selected status", () => {
    assert.equal(filterVerifications(records, {
        status: "approved",
    }).length, 1);
});

test("Combined filters work", () => {
    assert.equal(filterVerifications(records, {
        business_id: "10",
        status: "rejected",
    }).length, 1);
});

test("Pagination returns ten records", () => {
    const items = Array.from(
        { length: 25 },
        (_, id) => ({ id })
    );

    const result = paginateVerifications(items, 2);

    assert.equal(result.data.length, 10);
    assert.equal(result.current_page, 2);
    assert.equal(result.last_page, 3);
    assert.equal(result.from, 11);
    assert.equal(result.to, 20);
});

test("Pagination clamps invalid high page", () => {
    assert.equal(
        paginateVerifications(records, 99).current_page,
        1
    );
});

test("Empty pagination has correct boundaries", () => {
    const result = paginateVerifications([]);

    assert.equal(result.total, 0);
    assert.equal(result.from, 0);
    assert.equal(result.to, 0);
});