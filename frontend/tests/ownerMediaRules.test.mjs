import test from "node:test";
import assert from "node:assert/strict";

import {
    maxMediaSize,
    canManageMedia,
    mediaEndpoint,
    makeMediaForm,
    validateMedia,
    makeMediaPayload,
    mediaStatistics,
    sortMedia,
    safeMediaUrl,
} from "../src/utils/ownerMediaRules.js";

const form = {
    ...makeMediaForm(),
    file: { name: "photo.jpg", size: 1024 },
};

test("Business gallery endpoint", () => {
    assert.equal(
        mediaEndpoint(1),
        "/api/owner/businesses/1/media"
    );
});

test("Service gallery endpoint", () => {
    assert.equal(
        mediaEndpoint(1, 2),
        "/api/owner/businesses/1/services/2/media"
    );
});

test("Invalid business ID rejected", () => {
    assert.throws(() => mediaEndpoint("../admin"));
});

test("Invalid service ID rejected", () => {
    assert.throws(() => mediaEndpoint(1, "../admin"));
});

test("Active business can manage media", () => {
    assert.equal(canManageMedia({
        status: "active",
        verification_status: "approved",
    }), true);
});

for (const status of ["suspended", "archived"]) {
    test(`${status} business cannot manage media`, () => {
        assert.equal(canManageMedia({ status }), false);
    });
}

test("Suspended verification blocks writes", () => {
    assert.equal(canManageMedia({
        status: "active",
        verification_status: "suspended",
    }), false);
});

test("Missing business blocks writes", () => {
    assert.equal(canManageMedia(null), false);
});

for (const extension of ["jpg", "jpeg", "png", "webp", "JPG"]) {
    test(`${extension} accepted`, () => {
        assert.equal(validateMedia({
            ...form,
            file: { name: `photo.${extension}`, size: 1024 },
        }), "");
    });
}

for (const extension of ["svg", "php", "mp4", "exe"]) {
    test(`${extension} rejected`, () => {
        assert.notEqual(validateMedia({
            ...form,
            file: { name: `photo.${extension}`, size: 1024 },
        }), "");
    });
}

test("Maximum file size accepted", () => {
    assert.equal(validateMedia({
        ...form,
        file: { name: "photo.jpg", size: maxMediaSize },
    }), "");
});

test("Oversized file rejected", () => {
    assert.notEqual(validateMedia({
        ...form,
        file: { name: "photo.jpg", size: maxMediaSize + 1 },
    }), "");
});

test("Empty file rejected", () => {
    assert.notEqual(validateMedia({
        ...form,
        file: { name: "photo.jpg", size: 0 },
    }), "");
});

test("Missing file rejected on create", () => {
    assert.notEqual(validateMedia(makeMediaForm()), "");
});

test("Missing file accepted on metadata update", () => {
    assert.equal(validateMedia(makeMediaForm(), true), "");
});

test("Alternative text maximum accepted", () => {
    assert.equal(validateMedia({
        ...form,
        alt_text_en: "a".repeat(255),
    }), "");
});

test("Excessive alternative text rejected", () => {
    assert.notEqual(validateMedia({
        ...form,
        alt_text_ar: "a".repeat(256),
    }), "");
});

for (const order of ["-1", "1.5", "", "4294967296"]) {
    test(`Invalid sort order ${order} rejected`, () => {
        assert.notEqual(validateMedia({
            ...form,
            sort_order: order,
        }), "");
    });
}

test("Payload excludes protected fields and file", () => {
    assert.deepEqual(makeMediaPayload({
        ...form,
        business_id: 9,
        file_path: "unsafe",
    }), {
        alt_text_en: null,
        alt_text_ar: null,
        sort_order: 0,
        is_primary: false,
    });
});

test("Primary image appears first", () => {
    const records = [
        { id: 1, sort_order: 0, is_primary: false },
        { id: 2, sort_order: 5, is_primary: true },
    ];

    assert.equal(sortMedia(records)[0].id, 2);
    assert.equal(records[0].id, 1);
});

test("Media statistics use actual records", () => {
    assert.deepEqual(mediaStatistics([
        { media_type: "image", is_primary: true },
        { media_type: "video", is_primary: false },
    ]), {
        total: 2,
        images: 1,
        videos: 1,
        primary: 1,
    });
});

test("Relative media URL resolves correctly", () => {
    assert.equal(
        safeMediaUrl("/storage/photo.jpg", "http://localhost:8000"),
        "http://localhost:8000/storage/photo.jpg"
    );
});

test("Unsafe URL protocol rejected", () => {
    assert.equal(
        safeMediaUrl("javascript:alert(1)", "http://localhost:8000"),
        null
    );
});