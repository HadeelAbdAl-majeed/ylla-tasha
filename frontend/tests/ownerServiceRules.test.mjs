import test from "node:test";
import assert from "node:assert/strict";

import {
    canManageCatalog,
    canActivateService,
    makeServiceForm,
    makeOwnerServicePayload,
    validateOwnerService,
    serviceStatistics,
    filterServices,
    paginateServices,
} from "../src/utils/ownerServiceRules.js";

const approved = {
    id: 1,
    status: "active",
    verification_status: "approved",
};

const draft = {
    id: 2,
    status: "draft",
    verification_status: "not_applied",
};

const validForm = {
    ...makeServiceForm(),
    name_en: "Petra Tour",
    business_id: "1",
    price: "25.000",
};

const services = [
    {
        id: 1,
        name_en: "Petra Tour",
        business_id: 1,
        category_id: 2,
        price: "25.000",
        status: "active",
        type: "activity",
        payment_type: "full_payment",
        is_bookable: true,
    },
    {
        id: 2,
        name_en: "Hotel Stay",
        business_id: 2,
        category_id: 3,
        price: "80.000",
        status: "inactive",
        type: "accommodation",
        payment_type: "deposit",
        is_bookable: false,
    },
];

test("Approved business can manage catalog", () => {
    assert.equal(canManageCatalog(approved), true);
});

test("Draft business can manage catalog", () => {
    assert.equal(canManageCatalog(draft), true);
});

test("Missing business cannot manage catalog", () => {
    assert.equal(canManageCatalog(null), false);
});

test("Suspended business cannot manage catalog", () => {
    assert.equal(canManageCatalog({
        ...approved,
        status: "suspended",
    }), false);
});

test("Archived business cannot manage catalog", () => {
    assert.equal(canManageCatalog({
        ...approved,
        status: "archived",
    }), false);
});

test("Suspended verification prevents catalog writes", () => {
    assert.equal(canManageCatalog({
        ...approved,
        verification_status: "suspended",
    }), false);
});

test("Approved active business can activate services", () => {
    assert.equal(canActivateService(approved), true);
});

test("Draft business cannot activate services", () => {
    assert.equal(canActivateService(draft), false);
});

test("Hidden business cannot activate services", () => {
    assert.equal(canActivateService({
        ...approved,
        status: "hidden",
    }), false);
});

test("New services default to inactive", () => {
    assert.equal(makeServiceForm().status, "inactive");
});

test("Parent and protected IDs are excluded", () => {
    const payload = makeOwnerServicePayload({
        ...validForm,
        owner_id: 99,
        service_id: 99,
    });

    assert.equal("business_id" in payload, false);
    assert.equal("owner_id" in payload, false);
    assert.equal("service_id" in payload, false);
});

test("Valid inactive service passes validation", () => {
    assert.equal(
        validateOwnerService(validForm, draft),
        ""
    );
});

test("Unverified business cannot activate service", () => {
    assert.notEqual(
        validateOwnerService({
            ...validForm,
            status: "active",
        }, draft),
        ""
    );
});

test("Empty name is rejected", () => {
    assert.notEqual(
        validateOwnerService({
            ...validForm,
            name_en: " ",
        }, approved),
        ""
    );
});

test("Invalid deposit is rejected", () => {
    assert.notEqual(
        validateOwnerService({
            ...validForm,
            payment_type: "deposit",
            deposit_amount: "30",
        }, approved),
        ""
    );
});

test("Free reservation requires zero price", () => {
    assert.notEqual(
        validateOwnerService({
            ...validForm,
            payment_type: "free_reservation",
        }, approved),
        ""
    );
});

test("Free reservation with zero price is valid", () => {
    assert.equal(
        validateOwnerService({
            ...validForm,
            payment_type: "free_reservation",
            price: "0",
        }, approved),
        ""
    );
});

test("Statistics are calculated from owned services", () => {
    assert.deepEqual(
        serviceStatistics(services),
        {
            total: 2,
            active: 1,
            inactive: 1,
            bookable: 1,
        }
    );
});

test("Search is case insensitive", () => {
    assert.equal(
        filterServices(services, {
            search: "PETRA",
        }).length,
        1
    );
});

test("Business filter is applied", () => {
    assert.equal(
        filterServices(services, {
            business_id: "2",
        })[0].id,
        2
    );
});

test("Category filter is applied", () => {
    assert.equal(
        filterServices(services, {
            category_id: "3",
        })[0].id,
        2
    );
});

test("Inactive status filter is applied", () => {
    assert.equal(
        filterServices(services, {
            status: "inactive",
        })[0].id,
        2
    );
});

test("Payment filter is applied", () => {
    assert.equal(
        filterServices(services, {
            payment_type: "deposit",
        })[0].id,
        2
    );
});

test("Non-bookable filter is applied", () => {
    assert.equal(
        filterServices(services, {
            is_bookable: "0",
        })[0].id,
        2
    );
});

test("Price range filter is applied", () => {
    assert.equal(
        filterServices(services, {
            min_price: "20",
            max_price: "30",
        })[0].id,
        1
    );
});

test("Multiple filters work together", () => {
    assert.equal(
        filterServices(services, {
            status: "active",
            business_id: "2",
        }).length,
        0
    );
});

test("Pagination preserves total records", () => {
    const result = paginateServices(services, 1, 1);

    assert.equal(result.total, 2);
    assert.equal(result.last_page, 2);
    assert.equal(result.data.length, 1);
});

test("Out of range page is corrected", () => {
    assert.equal(
        paginateServices(services, 99, 1).current_page,
        2
    );
});

test("Empty result pagination is valid", () => {
    const result = paginateServices([]);

    assert.equal(result.total, 0);
    assert.equal(result.last_page, 1);
    assert.equal(result.from, null);
    assert.equal(result.to, null);
});