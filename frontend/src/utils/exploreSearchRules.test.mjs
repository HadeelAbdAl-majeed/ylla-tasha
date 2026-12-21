import test from "node:test";
import assert from "node:assert/strict";
import {
    readExploreQuery, serializeExploreQuery, buildExploreApiParams,
    validateExploreQuery, homeExploreUrl, emptyExploreQuery, exploreUrl,
    destinationExploreUrl, getRootCategory, paginationPages, parseExploreResult
} from "./exploreSearchRules.mjs";

test("home filters transfer to shareable route", () => {
    const path = homeExploreUrl({ location: "2", activity: "5", date: "2027-01-01", budget: "20" });
    assert.equal(path, "/explore?location_id=2&category_id=5&date=2027-01-01&max_price=20");
    const query = readExploreQuery(path.split("?")[1]);
    assert.deepEqual(buildExploreApiParams(query), {
        page: 1, per_page: 6, sort: "latest", location_id: "2",
        category_id: "5", date: "2027-01-01", max_price: "20"
    });
});

test("query round trip preserves zero price, keyword, sort and page", () => {
    const query = readExploreQuery("q=Petra+Tour&min_price=0&max_price=50.500&sort=price_desc&page=3");
    assert.deepEqual(readExploreQuery(serializeExploreQuery(query)), query);
    assert.equal(buildExploreApiParams(query).min_price, "0");
    assert.equal(query.page, 3);
});

test("unsafe ids and unsupported sort/page normalize", () => {
    const query = readExploreQuery("location_id=abc&category_id=-2&sort=bad&page=9999999");
    assert.equal(query.location_id, "");
    assert.equal(query.category_id, "");
    assert.equal(query.sort, "latest");
    assert.equal(query.page, 1);
});

test("filter validations stop invalid dates and price ranges", () => {
    const today = "2027-01-01";
    assert.equal(validateExploreQuery({ ...emptyExploreQuery, date: "2026-12-31" }, today), "date");
    assert.equal(validateExploreQuery({ ...emptyExploreQuery, date: "2027-02-30" }, today), "date");
    assert.equal(validateExploreQuery(readExploreQuery("date=2027-01-01invalid"), today), "date");
    assert.equal(validateExploreQuery({ ...emptyExploreQuery, min_price: "1e3" }, today), "price");
    assert.equal(validateExploreQuery({ ...emptyExploreQuery, min_price: "20", max_price: "10" }, today), "range");
    assert.equal(validateExploreQuery({ ...emptyExploreQuery, max_price: "0", date: today }, today), "");
});

test("clearing filters removes query params", () => {
    assert.equal(exploreUrl(emptyExploreQuery), "/explore");
});

test("category parent lookup handles nested categories and cycles", () => {
    const values = [{ id: 1, parent_id: null }, { id: 2, parent_id: 1 }, { id: 3, parent_id: 2 }];
    assert.equal(getRootCategory(values, 3), "1");
    assert.equal(getRootCategory([{ id: 1, parent_id: 1 }], 1), "");
});

test("destination uses an actual matching location and keyword fallback", () => {
    const destination = { en: { name: "Petra" }, ar: { name: "البتراء" } };
    assert.equal(destinationExploreUrl(destination, [{ id: 9, name_ar: "البتراء" }]), "/explore?location_id=9");
    assert.equal(destinationExploreUrl(destination, []), "/explore?q=Petra");
});

test("pagination window remains in valid bounds", () => {
    assert.deepEqual(paginationPages(1, 3), [1, 2, 3]);
    assert.deepEqual(paginationPages(10, 10), [6, 7, 8, 9, 10]);
});

test("Laravel pagination result is validated", () => {
    assert.deepEqual(parseExploreResult({ data: [{ id: 1 }], total: 7, last_page: 2, current_page: 1 }), {
        items: [{ id: 1 }], total: 7, lastPage: 2, currentPage: 1
    });
    assert.throws(() => parseExploreResult({ data: [], total: -1 }));
});
