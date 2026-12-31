import test from "node:test";
import assert from "node:assert/strict";
import { advertisementWindow, advertisementWindows, parseStart, getEligibleOffers, canPayAdvertisement, advertisementTypes } from "../src/utils/ownerAdvertisementRules.js";
import { adText, adName, adPlacement } from "../src/utils/ownerAdvertisementPresentation.js";

const start = Date.parse("2026-12-27T08:00:00Z");
const end = start + 7 * 86400000;
const ad = { status: "active", starts_at: new Date(start).toISOString(), ends_at: new Date(end).toISOString(), price: "7.000" };
const business = { type: "commercial", status: "active", verification_status: "approved" };

test("A paid active record before its start is scheduled, not currently in window", () => {
    assert.equal(advertisementWindow(ad, start - 1), "Scheduled");
});
test("Campaign window includes start but excludes end", () => {
    assert.equal(advertisementWindow(ad, start), "In campaign window");
    assert.equal(advertisementWindow(ad, end - 1), "In campaign window");
    assert.equal(advertisementWindow(ad, end), "Window ended");
});
test("Expired and rejected records never appear in a current window", () => {
    for (const status of ["expired", "rejected", "cancelled"]) {
        assert.equal(advertisementWindow({ ...ad, status }, start), "Not active");
    }
});
test("Unpaid requests are not advertised as scheduled and payment must precede start", () => {
    for (const status of ["approved", "pending"]) {
        assert.equal(advertisementWindow({ ...ad, status }, start - 1), "Not active");
        assert.equal(advertisementWindow({ ...ad, status }, start), "Payment window missed");
    }
    assert.equal(canPayAdvertisement(business, { ...ad, status: "approved" }, start - 1), true);
    assert.equal(canPayAdvertisement(business, { ...ad, status: "approved" }, start), false);
});
test("Missing clock, reversed dates or invalid dates cannot be considered current", () => {
    assert.equal(advertisementWindow(ad, null), "Unknown dates");
    assert.equal(advertisementWindow({ ...ad, ends_at: ad.starts_at }, start), "Unknown dates");
    assert.equal(advertisementWindow({ ...ad, starts_at: "bad" }, start), "Unknown dates");
});
test("Jordan wall-clock parsing rejects normalized impossible dates", () => {
    assert.equal(parseStart("2027-02-28T11:00"), Date.parse("2027-02-28T08:00:00Z"));
    assert.equal(parseStart("2028-02-29T11:00:32"), Date.parse("2028-02-29T08:00:32Z"));
    for (const input of ["2027-02-29T11:00", "2027-04-31T11:00", "2027-01-01T24:00"]) {
        assert.ok(Number.isNaN(parseStart(input)));
    }
});
test("Offer coverage must include all seven days with inclusive boundary", () => {
    const offer = { id: 1, status: "active", starts_at: ad.starts_at, ends_at: ad.ends_at };
    assert.deepEqual(getEligibleOffers([offer], "2026-12-27T11:00"), [offer]);
    assert.deepEqual(getEligibleOffers([{ ...offer, ends_at: new Date(end - 1).toISOString() }], "2026-12-27T11:00"), []);
});
test("Every campaign period and package description has Arabic copy", () => {
    for (const key of [...advertisementWindows, ...advertisementTypes.map(adPlacement)]) {
        assert.notEqual(adText(true, key), key);
        assert.equal(adText(false, key), key);
    }
    assert.equal(adName({ title_en: "Cafe" }, true, "title"), "Cafe");
    assert.equal(adName({ title_en: "Cafe", title_ar: "مقهى" }, true, "title"), "مقهى");
});
