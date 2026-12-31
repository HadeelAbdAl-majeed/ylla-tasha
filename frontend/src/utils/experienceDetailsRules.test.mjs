import test from "node:test";
import assert from "node:assert/strict";
import { validExperienceId, experiencePath, initialBookingDate, priceInFils, estimateTotal, usableSlots, safeExploreReturn } from "./experienceDetailsRules.mjs";

test("detail links carry a valid search date and reject invalid IDs", () => {
    assert.equal(experiencePath(22, "2027-01-03"), "/experiences/22?date=2027-01-03");
    assert.equal(experiencePath("abc"), "/explore");
    assert.equal(validExperienceId("0"), false);
});
test("Jordan date is used across the UTC day boundary", () => {
    const now = new Date("2027-01-01T22:00:00Z");
    assert.equal(initialBookingDate("2027-01-01", now), "2027-01-02");
    assert.equal(initialBookingDate("2027-01-03", now), "2027-01-03");
});
test("fils calculations are exact and bounded", () => {
    assert.equal(priceInFils("25.050"), 25050);
    assert.equal(estimateTotal("0.125", 3, 4), 375);
    assert.equal(estimateTotal("25.000", 2, 8), 50000);
    assert.equal(estimateTotal("25.000", 9, 8), null);
    assert.equal(estimateTotal("999999999.999", 2, 8), null);
    assert.equal(priceInFils("-1"), null);
    assert.equal(priceInFils(null), null);
    assert.equal(priceInFils("1.0001"), null);
});
test("availability filters expired and wrong-day slots and invalid prices", () => {
    const slots = { data: [
        {id:1, starts_at:"2027-01-02T07:00:00Z",ends_at:"2027-01-02T08:00:00Z",remaining_capacity:2,price:"15.000"},
        {id:2, starts_at:"2027-01-02T22:00:00Z",ends_at:"2027-01-02T23:00:00Z",remaining_capacity:3,price:"20.000"},
        {id:3, starts_at:"2027-01-02T07:00:00Z",ends_at:"2027-01-02T08:00:00Z",remaining_capacity:0,price:"15.000"},
        {id:4, starts_at:"2027-01-02T07:00:00Z",ends_at:"2027-01-02T08:00:00Z",remaining_capacity:1,price:null}
    ]};
    assert.deepEqual(usableSlots(slots,"2027-01-02",new Date("2027-01-02T05:00:00Z")).map(slot => slot.id), [1]);
    assert.deepEqual(usableSlots(slots,"2027-01-02",new Date("2027-01-02T09:00:00Z")), []);
});
test("breadcrumb only accepts internal Explore paths", () => {
    assert.equal(safeExploreReturn("/explore?date=2027-01-03"), "/explore?date=2027-01-03");
    assert.equal(safeExploreReturn("//example.com"), "/explore");
});

import { splitExperienceDescription } from "./experienceDetailsRules.mjs";
test("separates trailing bilingual photo attribution without losing the booking notice", () => {
    const credit = "Image — Creator · CC BY-SA 4.0 · https://commons.wikimedia.org/wiki/File:Image.jpg";
    for (const marker of ["Photo credits:", "مصادر الصور:", "مصادر الصور المرجعية:"]) {
        const text = `Local test. No real payment.\r\n${marker}\r\n${credit}`;
        assert.deepEqual(splitExperienceDescription(text), { description: "Local test. No real payment.", credits: credit });
    }
    assert.deepEqual(splitExperienceDescription("Ordinary description, photo credits: in a sentence."), { description: "Ordinary description, photo credits: in a sentence.", credits: "" });
});

import { photoAttributions, publicExperienceDescription } from "./photoAttributions.mjs";
test("all 87 reference photos are attributed centrally and only registered credits disappear from posts", () => {
    assert.equal(photoAttributions.flatMap(x => x.photos).length, 87);
    const photos = photoAttributions[0].photos;
    const credits = photos.map(p => `${p.title} — ${p.artist} · ${p.license} · ${p.source} · ${p.licenseUrl || ""}`).join("\n");
    for (const heading of ["Photo credits:", "مصادر الصور:"]) {
        assert.equal(publicExperienceDescription(`Local test. No payment.\n${heading}\n${credits}`), "Local test. No payment.");
    }
    const unknown = "Description\nPhoto credits:\nOther artist · https://example.com/photo";
    assert.equal(publicExperienceDescription(unknown), unknown);
});
