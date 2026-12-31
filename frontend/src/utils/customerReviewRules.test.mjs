import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { reviewView, reviewPage, reviewPath, reviewPayload, canWriteReview, canEditReview, validateReviewPage } from "./customerReviewRules.mjs";
import { safeCustomerReturn } from "./customerAuthRules.mjs";
const booking = { id: 42, status: "completed", booking_number: "YT-42", can_review: true };
const review = { id: 11, booking_id: 42, status: "published", rating: 5, comment: null, owner_reply: "Thanks!" };
test("review paths are allowlisted, canonical and bounded", () => {
    assert.equal(reviewView("bad"), "ready");
    assert.equal(reviewPage("10001"), 1);
    assert.equal(reviewPage("1.5"), 1);
    assert.equal(reviewPath("submitted", 2), "/account/reviews?view=submitted&page=2");
    assert.equal(safeCustomerReturn(reviewPath("submitted", 2)), reviewPath("submitted", 2));
    assert.equal(safeCustomerReturn("/account/reviews/../admin"), "/explore");
});
test("write eligibility uses server flag; only published reviews can be edited", () => {
    assert.ok(canWriteReview(booking));
    for (const row of [{...booking,can_review:false}, {...booking,status:"confirmed"}, {...booking,can_review:"true"}, {...booking,id:0}]) assert.ok(!canWriteReview(row));
    assert.ok(canEditReview(review));
    for (const status of ["hidden","removed","bogus"]) assert.ok(!canEditReview({...review,status}));
});
test("review form accepts optional comment and 1–5 integer stars; counts Unicode", () => {
    assert.deepEqual(reviewPayload(5,"  "),{rating:5,comment:null});
    assert.deepEqual(reviewPayload(1," hello "),{rating:1,comment:"hello"});
    for (const v of [0,6,2.5,"5",null]) assert.equal(reviewPayload(v,"ok"),null);
    assert.ok(reviewPayload(5,"🙂".repeat(3000)));
    assert.equal(reviewPayload(5,"🙂".repeat(3001)),null);
});
test("review and booking pages validate response shape, status and summary", () => {
    const payload = {success:true,data:{data:[booking],total:1,current_page:1,last_page:1},summary:{ready:1,submitted:2}};
    assert.equal(validateReviewPage(payload,"ready").items[0].id,42);
    assert.throws(()=>validateReviewPage({...payload,summary:{ready:0,submitted:2}},"ready"));
    const submitted={...payload,data:{...payload.data,total:2,data:[review]}};
    assert.equal(validateReviewPage(submitted,"submitted").items[0].owner_reply,"Thanks!");
    assert.throws(()=>validateReviewPage({...submitted,data:{...submitted.data,data:[{...review,rating:6}]}},"submitted"));
    assert.throws(()=>validateReviewPage(payload,"submitted"));
});
test("integrated route, booking CTA, approved typography and real endpoints", () => {
    const read = path => readFileSync(new URL(path,import.meta.url),"utf8");
    assert.match(read("../App.jsx"),/path="account\/reviews"/);
    const account=read("../pages/public/CustomerAccountPage.jsx");
    assert.match(account,/booking\.can_review === true/);
    assert.match(account,/<BookingReviewPanel/);
    assert.match(account,/<CustomerReviews/);
    assert.match(read("../components/public/layout/PublicNavbar.jsx"),/to="\/account\/reviews"/);
    const service=read("../services/customerReviewService.js");
    for(const path of ["/api/customer/reviews","/review`","/sanctum/csrf-cookie"]) assert.ok(service.includes(path),path);
    const css=read("../styles/public/pages/customer-reviews.css");
    assert.match(css,/var\(--yt-ds-font-en\)/);
    assert.match(css,/var\(--yt-ds-font-ar\)/);
    assert.match(css,/font-size: 36px/);
    assert.match(css,/font-size: 28px/);
    assert.doesNotMatch(css,/Playfair Display/);
});
