import test from "node:test";
import assert from "node:assert/strict";
import { ownerApplicationProgress, missingOwnerDocuments } from "./ownerApplicationProgress.mjs";
test("application progress follows server-reported statuses only", () => {
    assert.deepEqual(ownerApplicationProgress("not_applied"), ["current","upcoming","upcoming"]);
    assert.deepEqual(ownerApplicationProgress("pending"), ["complete","current","upcoming"]);
    assert.deepEqual(ownerApplicationProgress("approved"), ["complete","complete","ready"]);
    assert.deepEqual(ownerApplicationProgress("rejected"), ["complete","attention","upcoming"]);
    assert.deepEqual(ownerApplicationProgress("suspended"), ["paused","paused","paused"]);
    assert.deepEqual(ownerApplicationProgress(null), ["unknown","unknown","unknown"]);
});
test("existing incomplete applications are identified without assuming unavailable data is missing", () => {
    assert.deepEqual(missingOwnerDocuments(undefined), []);
    assert.deepEqual(missingOwnerDocuments([]), ["identity","business_registration"]);
    assert.deepEqual(missingOwnerDocuments([{document_type:"identity"}]), ["business_registration"]);
    assert.deepEqual(missingOwnerDocuments([{document_type:"identity"},{document_type:"business_registration"}]), []);
});
