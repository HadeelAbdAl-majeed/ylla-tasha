import test from "node:test";
import assert from "node:assert/strict";
import { buildSearchParams, getJordanDate, isSearchDate } from "./publicSearchRules.mjs";

test("empty filters", () => {
    assert.deepEqual(
        buildSearchParams({}),
        {
            page: 1,
            per_page: 12,
            sort: "latest"
        }
    );
});

test("combined filters", () => {
    assert.deepEqual(
        buildSearchParams({
            location: "2",
            activity: "5",
            budget: "20"
        }, 3),
        {
            page: 3,
            per_page: 12,
            sort: "latest",
            location_id: 2,
            category_id: 5,
            max_price: 20
        }
    );
});

test("invalid filters", () => {
    const result = buildSearchParams({
        location: "-1",
        activity: "abc",
        budget: "-20"
    });

    assert.equal("location_id" in result, false);
    assert.equal("category_id" in result, false);
    assert.equal("max_price" in result, false);
});

test("free experiences", () => {
    assert.equal(
        buildSearchParams({ budget: "0" }).max_price,
        0
    );
});

test("a selected date is sent with other filters", () => {
    const params = buildSearchParams({
        date: "2027-01-01",
        location: "2",
        budget: "20"
    });
    assert.equal(params.date, "2027-01-01");
    assert.equal(params.location_id, 2);
    assert.equal(params.max_price, 20);
});

test("invalid calendar dates are never sent", () => {
    for (const date of ["", "2027-02-30", "2027-13-01", "01/01/2027", "9999-01-01", null]) {
        assert.equal(isSearchDate(date), false);
        assert.equal("date" in buildSearchParams({ date }), false);
    }
    assert.equal(isSearchDate("2028-02-29"), true);
});

test("Jordan date changes at Jordan midnight, not UTC midnight", () => {
    assert.equal(getJordanDate(new Date("2027-01-01T20:59:00Z")), "2027-01-01");
    assert.equal(getJordanDate(new Date("2027-01-01T21:00:00Z")), "2027-01-02");
});