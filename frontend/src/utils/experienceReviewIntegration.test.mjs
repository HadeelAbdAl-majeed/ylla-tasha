import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { reviewItem } from "./reviewPresentation.mjs";
import { validateReviewPage } from "./customerReviewRules.mjs";

test("completed booking summary is matched to the actual selected service", () => {
    const item = {id: 42, status: "completed", booking_number: "YT-42", availability_slot: {
        service_id: 9, starts_at: "2027-01-02T07:00:00Z", service: {id: 9, name_en: "Forest walk", name_ar: "جولة غابة",
            business: {name_en: "Forest guides", name_ar: "مرشدون", location: {name_en: "Ajloun", name_ar: "عجلون"}}}
    }};
    const payload = {success:true,data:{data:[item],total:1,current_page:1,last_page:1},summary:{ready:1,submitted:0}};
    assert.equal(validateReviewPage(payload,"ready").items[0].availability_slot.service_id,9);
    assert.equal(reviewItem(item,false,false).title,"Forest walk");
    assert.equal(reviewItem(item,false,true).title,"جولة غابة");
    assert.equal(reviewItem(item,false,false).provider,"Forest guides · Ajloun");
});
test("experience detail reuses the real review API and refreshes after submission", () => {
    const read = path => readFileSync(new URL(path,import.meta.url),"utf8");
    const detail = read("../pages/public/ExperienceDetailsPage.jsx");
    const composer = read("../components/public/reviews/ExperienceReviewComposer.jsx");
    const service = read("../services/customerReviewService.js");
    assert.match(detail, /<ExperienceReviewComposer/);
    assert.match(detail, /onReviewSaved=\{\(\) => setRetry/);
    assert.match(composer, /getCustomerReviews\("ready", page, controller.signal, experienceId\)/);
    assert.match(composer, /<ReviewDialog/);
    assert.match(service, /service_id: Number\(serviceId\)/);
    assert.match(service, /Review response contains a different experience/);
});
