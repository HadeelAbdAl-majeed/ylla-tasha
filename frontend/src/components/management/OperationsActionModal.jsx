import { useRef, useState } from "react";
import ManagementModal from "./ManagementModal";

import {
    actionOptions,
    validateAction,
    label
} from "../../utils/adminOperationsRules";

import {
    executeOperationsAction
} from "../../services/adminOperationsService";

import { getApiError } from "../../utils/management";

export default function OperationsActionModal({
    kind,
    record,
    onClose,
    onSuccess
}) {
    const options = actionOptions(kind, record);

    const [status, setStatus] = useState("");
    const [resolution, setResolution] = useState("");
    const [confirmed, setConfirmed] = useState(false);
    const [busy, setBusy] = useState(false);
    const [uncertain, setUncertain] = useState(false);
    const [error, setError] = useState("");

    const lock = useRef(false);

    const validation = validateAction(
        kind, record, status, resolution, confirmed
    );

    async function submit(event) {
        event.preventDefault();

        if (lock.current || validation || uncertain) return;

        lock.current = true;
        setBusy(true);
        setError("");

        try {
            const result = await executeOperationsAction(
                kind, record, status, resolution
            );

            if (
                String(result?.id) !== String(record.id) ||
                result?.status !== status
            ) {
                setUncertain(true);
                setError("The result could not be verified. Refresh the records.");
                return;
            }

            onSuccess();
        } catch (requestError) {
            const code = requestError.response?.status;

            if (!code || code >= 500 || [404, 409].includes(code)) {
                setUncertain(true);
            }

            setError(getApiError(
                requestError,
                "Unable to complete the action."
            ));
        } finally {
            lock.current = false;
            setBusy(false);
        }
    }

    return (
        <ManagementModal
            title="Confirm Administrative Action"
            busy={busy}
            onClose={onClose}
        >
            <form onSubmit={submit}>
                <div className="modal-body">
                    <p>Record #{record.id}</p>

                    <p>
                        Current Status: <strong>{label(record.status)}</strong>
                    </p>

                    <label htmlFor="action-status" className="form-label">
                        New Status
                    </label>

                    <select
                        id="action-status"
                        className="form-select mb-3"
                        value={status}
                        required
                        disabled={busy || uncertain}
                        onChange={event => {
                            setStatus(event.target.value);
                            setConfirmed(false);
                        }}
                    >
                        <option value="">Select an action</option>

                        {options.map(option => (
                            <option key={option} value={option}>
                                {label(option)}
                            </option>
                        ))}
                    </select>

                    {kind === "reports" && (
                        <div className="mb-3">
                            <label
                                htmlFor="report-resolution"
                                className="form-label"
                            >
                                Resolution
                            </label>

                            <textarea
                                id="report-resolution"
                                className="form-control"
                                rows={5}
                                maxLength={3000}
                                required={["resolved", "dismissed"].includes(status)}
                                value={resolution}
                                disabled={busy || uncertain}
                                onChange={event => {
                                    setResolution(event.target.value);
                                    setConfirmed(false);
                                }}
                            />
                        </div>
                    )}

                    {status === "removed" && (
                        <div className="alert alert-danger">
                            Removed reviews cannot be restored through
                            the current moderation workflow.
                        </div>
                    )}

                    {kind === "trips" && (
                        <div className="alert alert-warning">
                            Cancelling a trip closes the trip and rejects
                            pending participation requests.
                        </div>
                    )}

                    {kind === "reports" &&
                        ["resolved", "dismissed"].includes(status) && (
                            <div className="alert alert-warning">
                                This closes the report. It does not
                                automatically remove the reported content.
                            </div>
                        )}

                    <div className="form-check">
                        <input
                            id="confirm-operation"
                            type="checkbox"
                            className="form-check-input"
                            checked={confirmed}
                            disabled={busy || uncertain}
                            onChange={event =>
                                setConfirmed(event.target.checked)}
                        />

                        <label
                            htmlFor="confirm-operation"
                            className="form-check-label"
                        >
                            I confirm this administrative decision.
                        </label>
                    </div>

                    {validation && (
                        <small className="text-muted d-block mt-2">
                            {validation}
                        </small>
                    )}

                    {error && (
                        <div className="alert alert-danger mt-3" role="alert">
                            {error}
                        </div>
                    )}

                    {uncertain && (
                        <p className="text-danger">
                            Close this dialog and refresh before retrying.
                        </p>
                    )}
                </div>

                <div className="modal-footer">
                    <button
                        type="button"
                        className="management-btn-secondary"
                        disabled={busy}
                        onClick={onClose}
                    >
                        Close
                    </button>

                    <button
                        type="submit"
                        className="btn btn-success"
                        disabled={busy || uncertain || Boolean(validation)}
                    >
                        {busy ? "Processing..." : "Confirm Action"}
                    </button>
                </div>
            </form>
        </ManagementModal>
    );
}