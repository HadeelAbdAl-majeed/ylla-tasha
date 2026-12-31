import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { reportTypes, reportStatus, reportPage, reportPath, reportPayload, reportTarget, validateReportPage, reportStatusLabel } from "./customerReportRules.mjs";
import { safeCustomerReturn } from "./customerAuthRules.mjs";

const sample = { id: 11, reportable_type: "business", reportable_id: 4, reason: "Safety concern", description: null,
    status: "pending", created_at: "2026-12-25T10:00:00Z", resolved_at: null };
const page = item => ({ success: true, data: { data: [item], total: 1, current_page: 1, last_page: 1 } });
test("only supported report types, positive target identities and selected reasons can be submitted", () => {
    for (const type of reportTypes) assert.deepEqual(reportPayload(type, "42", "Safety concern", " details "), { type, id: 42, reason: "Safety concern", description: "details" });
    for (const type of ["service", "offer", "admin", null]) assert.equal(reportPayload(type, 2, "Safety concern", ""), null);
    for (const id of [0, -1, "2/3", "2e3", "9007199254740992"]) assert.equal(reportPayload("business", id, "Safety concern", ""), null);
    assert.equal(reportPayload("trip", 2, "unknown", ""), null);
    assert.equal(reportPayload("trip", 2, "Other", " "), null);
    assert.equal(reportPayload("trip", 2, "Other", "x".repeat(3001)), null);
});
test("report filters, bounded pagination and safe login return paths", () => {
    assert.equal(reportStatus("anything"), "all");
    assert.equal(reportPage(10001), 1);
    assert.equal(reportPath("reviewing", 2), "/account/reports?status=reviewing&page=2");
    assert.equal(reportPath("invalid"), "/account/reports");
    assert.equal(safeCustomerReturn(reportPath("resolved", 3)), reportPath("resolved", 3));
    assert.equal(safeCustomerReturn("//example.com/account/reports"), "/explore");
});
test("server response is validated and mismatched status is rejected", () => {
    assert.equal(validateReportPage(page(sample), "all").total, 1);
    assert.throws(() => validateReportPage(page(sample), "resolved"));
    assert.throws(() => validateReportPage(page({ ...sample, status: "invented" }), "all"));
    assert.throws(() => validateReportPage(page({ ...sample, reportable_id: "bad" }), "all"));
    assert.throws(() => validateReportPage({ success: false }, "all"));
});
test("public targets only, never build an arbitrary user or review URL", () => {
    assert.deepEqual(reportTarget({ ...sample, target: { name_en: "Cafe", name_ar: "مقهى" } }, true), { name: "مقهى", path: null });
    assert.deepEqual(reportTarget({ ...sample, reportable_type: "trip", target: { title: "Hike" } }, false), { name: "Hike", path: "/outings/4" });
    for (const type of ["review", "user"]) assert.equal(reportTarget({ ...sample, reportable_type: type, target: { title: "Private", name_en: "Private" } }, false), null);
    assert.equal(reportTarget(sample, false), null);
    assert.notEqual(reportStatusLabel("dismissed", true), reportStatusLabel("dismissed", false));
});
test("account and contextual report entry points are connected to real source", () => {
    const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
    assert.match(read("../App.jsx"), /path="account\/reports"/);
    assert.match(read("../pages/public/CustomerAccountPage.jsx"), /<CustomerReports ar=\{ar\}/);
    assert.match(read("../pages/public/ExperienceDetailsPage.jsx"), /<ReportButton ar=\{ar\} type="business"/);
    assert.match(read("../pages/public/ExperienceDetailsPage.jsx"), /<ReportButton ar=\{ar\} type="review"/);
    assert.match(read("../pages/public/GroupOutingsPage.jsx"), /<ReportButton ar=\{ar\} type="trip"/);
    assert.match(read("../components/public/trips/MyOutings.jsx"), /<ReportButton ar=\{ar\} type="user"/);
});
