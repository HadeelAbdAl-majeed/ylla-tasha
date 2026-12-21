import test from "node:test";
import assert from "node:assert/strict";

import {
    getEligibleParents,
    formatCoordinates
} from "../src/utils/locationRules.js";

const parents = [
    {
        id: 1,
        name_en: "Jordan",
        type: "country",
        parent_id: null
    },
    {
        id: 2,
        name_en: "Amman",
        type: "governorate",
        parent_id: 1
    },
    {
        id: 3,
        name_en: "Amman City",
        type: "city",
        parent_id: 2
    },
    {
        id: 4,
        name_en: "District",
        type: "district",
        parent_id: 3
    },
    {
        id: 5,
        name_en: "Area",
        type: "area",
        parent_id: 4
    }
];

test("Country cannot have a parent", () => {
    assert.deepEqual(
        getEligibleParents(parents, "country"),
        []
    );
});

test("Governorate requires a country", () => {
    assert.deepEqual(
        getEligibleParents(parents, "governorate")
            .map(item => item.id),
        [1]
    );
});

test("City requires a governorate", () => {
    assert.deepEqual(
        getEligibleParents(parents, "city")
            .map(item => item.id),
        [2]
    );
});

test("District allows governorate and city", () => {
    assert.deepEqual(
        getEligibleParents(parents, "district")
            .map(item => item.id),
        [2, 3]
    );
});

test("Area allows governorate, city and district", () => {
    assert.deepEqual(
        getEligibleParents(parents, "area")
            .map(item => item.id),
        [2, 3, 4]
    );
});

test("Self and descendants cannot become parents", () => {
    assert.deepEqual(
        getEligibleParents(parents, "area", 2),
        []
    );
});

test("Existing circular relationships are rejected", () => {
    const circular = [
        { id: 8, type: "city", parent_id: 9 },
        { id: 9, type: "district", parent_id: 8 }
    ];

    assert.deepEqual(
        getEligibleParents(circular, "area"),
        []
    );
});

test("Coordinates preserve zero values", () => {
    assert.equal(
        formatCoordinates({
            latitude: 0,
            longitude: 0
        }),
        "0.0000, 0.0000"
    );
});

test("Missing coordinates display Not Set", () => {
    assert.equal(
        formatCoordinates({
            latitude: null,
            longitude: 35
        }),
        "Not Set"
    );
});