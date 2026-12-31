import test from "node:test";
import assert from "node:assert/strict";

import {
    isPending,
    canApprove,
    canReject,
    validateRejectionReason,
    fullName,
    formatLabel,
    formatDate,
    badgeColor,
    makeFilterParams,
    documentFilename
} from "../src/utils/verificationRules.js";

test("Pending request is reviewable", () => {
    assert.equal(isPending({
        status: "pending"
    }), true);
});

test("Pending request with documents can be approved", () => {
    assert.equal(canApprove({
        status: "pending",
        documents: [{ id: 1, file_available: true }]
    }), true);
});

test("Approval requires documents", () => {
    assert.equal(canApprove({
        status: "pending",
        documents: []
    }), false);
});

test("Missing documents prevent approval", () => {
    assert.equal(canApprove({
        status: "pending"
    }), false);
});

test("Processed requests cannot be approved", () => {
    for (const status of [
        "approved", "rejected", "cancelled"
    ]) {
        assert.equal(canApprove({
            status,
            documents: [{ id: 1, file_available: true }]
        }), false);
    }
});

test("Pending request can be rejected without documents", () => {
    assert.equal(canReject({
        status: "pending",
        documents: []
    }), true);
});

test("Processed requests cannot be rejected", () => {
    for (const status of [
        "approved", "rejected", "cancelled"
    ]) {
        assert.equal(canReject({ status }), false);
    }
});

test("Missing verification is not reviewable", () => {
    assert.equal(canApprove(null), false);
    assert.equal(canReject(null), false);
});

test("Empty rejection reason is invalid", () => {
    assert.notEqual(validateRejectionReason(""), "");
});

test("Whitespace rejection reason is invalid", () => {
    assert.notEqual(validateRejectionReason("    "), "");
});

test("Short rejection reason is invalid", () => {
    assert.notEqual(validateRejectionReason("abc"), "");
});

test("Five character rejection reason is accepted", () => {
    assert.equal(validateRejectionReason("abcde"), "");
});

test("Rejection reason is trimmed", () => {
    assert.notEqual(validateRejectionReason("  abc  "), "");
});

test("Maximum rejection reason is accepted", () => {
    assert.equal(
        validateRejectionReason("a".repeat(5000)),
        ""
    );
});

test("Excessive rejection reason is rejected", () => {
    assert.notEqual(
        validateRejectionReason("a".repeat(5001)),
        ""
    );
});

test("Applicant name is formatted correctly", () => {
    assert.equal(fullName({
        first_name: "Test",
        last_name: "Applicant"
    }), "Test Applicant");
});

test("Missing applicant is handled", () => {
    assert.equal(fullName(null), "—");
});

test("Status labels are formatted", () => {
    assert.equal(formatLabel("not_applied"), "Not Applied");
});

test("Status badge colors match original design", () => {
    assert.equal(badgeColor("pending"), "warning");
    assert.equal(badgeColor("approved"), "success");
    assert.equal(badgeColor("rejected"), "danger");
    assert.equal(badgeColor("cancelled"), "neutral");
});

test("Empty filters are omitted", () => {
    assert.deepEqual(makeFilterParams({
        search: "  ",
        type: "",
        status: ""
    }, 1), { page: 1 });
});

test("Active filters are preserved", () => {
    assert.deepEqual(makeFilterParams({
        search: " Test ",
        type: "owner",
        status: "pending"
    }, 2), {
        page: 2,
        search: "Test",
        type: "owner",
        status: "pending"
    });
});

test("Download filename is extracted", () => {
    assert.equal(documentFilename(
        'attachment; filename="identity.pdf"',
        1
    ), "identity.pdf");
});

test("Encoded download filename is supported", () => {
    assert.equal(documentFilename(
        "attachment; filename*=UTF-8''identity%20card.pdf",
        1
    ), "identity card.pdf");
});

test("Missing filename uses safe fallback", () => {
    assert.equal(
        documentFilename("", 7),
        "verification-document-7"
    );
});

test("Unsafe filename separators are removed", () => {
    const filename = documentFilename(
        'attachment; filename="../identity.pdf"',
        1
    );

    assert.equal(filename.includes("/"), false);
});

test("Invalid dates are handled", () => {
    assert.equal(formatDate(null), "—");
    assert.equal(formatDate("invalid"), "—");
});

test("Every document must be available before approval", () => {
    assert.equal(canApprove({status:"pending",documents:[{id:1,file_available:true},{id:2,file_available:false}]}),false);
    assert.equal(canApprove({status:"pending",documents:[{id:1}]}),false);
    assert.equal(canApprove({status:"pending",documents:[{id:1,file_available:true},{id:2,file_available:true}]}),true);
});
test("Rejection reason counts Unicode code points", () => {
    assert.notEqual(validateRejectionReason("😀😀😀"), "");
    assert.equal(validateRejectionReason("😀😀😀😀😀"), "");
});
