import { useEffect, useRef, useState } from "react";

import {
    Shield,
    ShieldCheck,
    ShieldX,
    Clock,
    Search,
    RotateCcw,
    Eye,
    FileText,
    Plus,
    Upload,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";

import {
    getVerificationCenter,
    createVerification,
} from "../../services/ownerVerificationService";

import {
    documentTypes,
    canSubmitVerification,
    validateVerification,
    verificationStatistics,
    filterVerifications,
    paginateVerifications,
} from "../../utils/ownerVerificationRules";

import {
    formatLabel,
    formatDate,
    badgeColor,
    verificationStatuses,
} from "../../utils/verificationRules";

import { getApiError } from "../../utils/management";

const emptyFilters = {
    search: "",
    status: "",
    business_id: "",
};

function Badge({ value }) {
    return (
        <span className={`management-badge ${badgeColor(value)}`}>
            {formatLabel(value)}
        </span>
    );
}

function VerificationForm({
    businesses,
    onClose,
    onSaved,
    onConflict,
}) {
    const [businessId, setBusinessId] = useState("");
    const [form, setForm] = useState({
        document_type: "",
        document: null,
        notes: "",
    });

    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const lock = useRef(false);

    const eligible = businesses.filter(canSubmitVerification);

    function change(name, value) {
        setForm(previous => ({
            ...previous,
            [name]: value,
        }));

        setError("");
    }

    async function submit(event) {
        event.preventDefault();

        if (lock.current) return;

        const business = eligible.find(
            item => String(item.id) === businessId
        );

        if (!business) {
            setError("Select an eligible business.");
            return;
        }

        const validationError = validateVerification(form);

        if (validationError) {
            setError(validationError);
            return;
        }

        lock.current = true;
        setBusy(true);
        setError("");

        try {
            const response = await createVerification(
                business.id,
                form
            );

            onSaved(response.message);
        } catch (requestError) {
            setError(getApiError(requestError));

            if (requestError.response?.status === 409) {
                onConflict();
            }
        } finally {
            lock.current = false;
            setBusy(false);
        }
    }

    return (
        <ManagementModal
            title="Submit Verification Request"
            onClose={onClose}
            busy={busy}
            large
        >
            {close => (
                <form onSubmit={submit}>
                    <div className="modal-body">
                        {error && (
                            <div className="alert alert-danger" role="alert">
                                {error}
                            </div>
                        )}

                        <div className="alert alert-info">
                            Submit a valid supporting document.
                            Your request will be reviewed by an administrator.
                        </div>

                        <fieldset disabled={busy}>
                            <div className="mb-3">
                                <label
                                    htmlFor="verification-business"
                                    className="form-label"
                                >
                                    Business *
                                </label>

                                <select
                                    id="verification-business"
                                    className="form-select"
                                    value={businessId}
                                    required
                                    onChange={event =>
                                        setBusinessId(event.target.value)
                                    }
                                >
                                    <option value="">
                                        Select Business
                                    </option>

                                    {eligible.map(item => (
                                        <option key={item.id} value={item.id}>
                                            {item.name_en}
                                        </option>
                                    ))}
                                </select>

                                {!eligible.length && (
                                    <p className="small text-muted mt-2">
                                        No businesses are eligible for verification.
                                    </p>
                                )}
                            </div>

                            <div className="mb-3">
                                <label
                                    htmlFor="verification-document-type"
                                    className="form-label"
                                >
                                    Document Type *
                                </label>

                                <select
                                    id="verification-document-type"
                                    className="form-select"
                                    value={form.document_type}
                                    required
                                    onChange={event =>
                                        change("document_type", event.target.value)
                                    }
                                >
                                    <option value="">
                                        Select Document Type
                                    </option>

                                    {documentTypes.map(type => (
                                        <option key={type} value={type}>
                                            {formatLabel(type)}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="mb-3">
                                <label
                                    htmlFor="verification-document"
                                    className="form-label"
                                >
                                    Supporting Document *
                                </label>

                                <input
                                    id="verification-document"
                                    type="file"
                                    className="form-control"
                                    accept=".pdf,.jpg,.jpeg,.png"
                                    required
                                    onChange={event =>
                                        change(
                                            "document",
                                            event.target.files?.[0] ?? null
                                        )
                                    }
                                />

                                <small className="text-muted">
                                    PDF, JPG, JPEG or PNG. Maximum 5 MB.
                                </small>
                            </div>

                            {form.document && (
                                <div className="verification-document mb-3">
                                    <div className="d-flex align-items-center gap-2">
                                        <FileText size={18} />

                                        <span style={{ overflowWrap: "anywhere" }}>
                                            {form.document.name}
                                        </span>
                                    </div>

                                    <small>
                                        {(form.document.size / 1024).toFixed(1)} KB
                                    </small>
                                </div>
                            )}

                            <div className="mb-3">
                                <label
                                    htmlFor="verification-notes"
                                    className="form-label"
                                >
                                    Additional Notes
                                </label>

                                <textarea
                                    id="verification-notes"
                                    className="form-control"
                                    rows={4}
                                    maxLength={5000}
                                    value={form.notes}
                                    onChange={event =>
                                        change("notes", event.target.value)
                                    }
                                />

                                <small className="text-muted">
                                    {form.notes.length}/5000
                                </small>
                            </div>
                        </fieldset>
                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            className="management-secondary-btn"
                            disabled={busy}
                            onClick={close}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="management-primary-btn"
                            disabled={busy || !eligible.length}
                        >
                            <Upload size={17} />
                            {busy ? "Submitting..." : "Submit Request"}
                        </button>
                    </div>
                </form>
            )}
        </ManagementModal>
    );
}

function VerificationDetails({ verification, onClose }) {
    const details = [
        ["Request ID", verification.id],
        ["Business", verification.business?.name_en],
        ["Verification Type", formatLabel(verification.type)],
        ["Request Status", formatLabel(verification.status)],
        ["Current Business Verification", formatLabel(
            verification.business?.verification_status
        )],
        ["Notes", verification.notes],
        ["Rejection Reason", verification.rejection_reason],
        ["Submitted At", formatDate(verification.created_at)],
        ["Reviewed At", formatDate(verification.reviewed_at)],
    ];

    return (
        <ManagementModal
            title="Verification Details"
            onClose={onClose}
            large
        >
            {close => (
                <>
                    <div className="modal-body">
                        {verification.status === "rejected" && (
                            <div className="alert alert-warning">
                                Review the rejection reason before
                                submitting another verification request.
                            </div>
                        )}

                        {details.map(([label, value]) => (
                            <div
                                className="management-detail-row"
                                key={label}
                            >
                                <strong>{label}</strong>

                                <span style={{
                                    overflowWrap: "anywhere",
                                    whiteSpace: "pre-wrap",
                                }}>
                                    {value == null || value === ""
                                        ? "\u2014"
                                        : String(value)}
                                </span>
                            </div>
                        ))}

                        <hr className="my-4" />

                        <h6 className="verification-section-title">
                            Supporting Documents
                        </h6>

                        {!verification.documents?.length ? (
                            <p className="text-muted">
                                No supporting documents found.
                            </p>
                        ) : verification.documents.map(item => (
                            <div
                                className="verification-document"
                                key={item.id}
                            >
                                <div className="d-flex align-items-center gap-2">
                                    <FileText size={18} />

                                    <span>
                                        {formatLabel(item.document_type)}
                                    </span>
                                </div>

                                <small>
                                    {formatDate(item.created_at)}
                                </small>
                            </div>
                        ))}
                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            className="management-secondary-btn"
                            onClick={close}
                        >
                            Close
                        </button>
                    </div>
                </>
            )}
        </ManagementModal>
    );
}

export default function OwnerVerifications() {
    const [result, setResult] = useState(null);
    const [filters, setFilters] = useState(emptyFilters);
    const [page, setPage] = useState(1);
    const [version, setVersion] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [selected, setSelected] = useState(null);

    useEffect(() => {
        const controller = new AbortController();

        async function load() {
            try {
                const response = await getVerificationCenter(
                    controller.signal
                );

                if (controller.signal.aborted) return;

                setResult(response);
                setError("");
                setLoading(false);
            } catch (requestError) {
                if (controller.signal.aborted) return;

                setError(getApiError(requestError));
                setLoading(false);
            }
        }

        void load();

        return () => controller.abort();
    }, [version]);

    function refresh() {
        setLoading(true);
        setError("");
        setVersion(previous => previous + 1);
    }

    function changeFilter(name, value) {
        setFilters(previous => ({
            ...previous,
            [name]: value,
        }));

        setPage(1);
    }

    function reset() {
        setFilters({ ...emptyFilters });
        setPage(1);
    }

    function saved(message) {
        setShowForm(false);
        setNotice(message || "Verification request submitted.");
        setPage(1);
        refresh();
    }

    const businesses = result?.businesses ?? [];
    const records = result?.records ?? [];

    const statistics = result
        ? verificationStatistics(records)
        : {};

    const pagination = paginateVerifications(
        filterVerifications(records, filters),
        page
    );

    const cards = [
        [
            "Total Requests", "total", Shield,
            "green", "All business verification requests",
        ],
        [
            "Pending Requests", "pending", Clock,
            "gold", "Awaiting admin review",
        ],
        [
            "Approved Requests", "approved", ShieldCheck,
            "green", "Approved verifications",
        ],
        [
            "Rejected Requests", "rejected", ShieldX,
            "gold", "Rejected verifications",
        ],
    ];

    return (
        <div
            id="ownerVerificationsManagement"
            className="management-page"
        >
            <header className="management-header">
                <div>
                    <h1>Business Verifications</h1>

                    <p>
                        Verify your businesses and track verification requests.
                    </p>
                </div>

                <button
                    type="button"
                    className="management-primary-btn"
                    disabled={
                        loading
                        || Boolean(error)
                        || !businesses.some(canSubmitVerification)
                    }
                    onClick={() => {
                        setNotice("");
                        setShowForm(true);
                    }}
                >
                    <Plus size={18} />
                    New Request
                </button>
            </header>

            <div className="dashboard-statistics">
                {cards.map(([label, key, Icon, color, description]) => (
                    <DashboardStatCard
                        key={key}
                        label={label}
                        value={statistics[key]}
                        icon={Icon}
                        color={color}
                        description={description}
                    />
                ))}
            </div>

            {notice && (
                <div className="alert alert-success" role="status">
                    {notice}
                </div>
            )}

            {!loading && !error && !businesses.some(canSubmitVerification) && (
                <div className="alert alert-info">
                    {businesses.length
                        ? "None of your businesses currently require a new verification request."
                        : "Create a business before submitting a verification request."}
                </div>
            )}

            <section className="management-card mb-4">
                <div className="p-3">
                    <h6 className="fw-bold mb-0">
                        Business Verification Status
                    </h6>
                </div>

                <div className="table-responsive">
                    <table className="table management-table">
                        <thead>
                            <tr>
                                <th scope="col">Business</th>
                                <th scope="col">Business Status</th>
                                <th scope="col">Verification Status</th>
                                <th scope="col">Eligibility</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading || error || !businesses.length ? (
                                <tr>
                                    <td colSpan={4} className="text-center py-4 text-muted">
                                        {loading
                                            ? "Loading businesses..."
                                            : error
                                                ? "Unable to load businesses."
                                                : "No businesses found."}
                                    </td>
                                </tr>
                            ) : businesses.map(business => (
                                <tr key={business.id}>
                                    <td>{business.name_en}</td>

                                    <td>
                                        <Badge value={business.status} />
                                    </td>

                                    <td>
                                        <Badge value={business.verification_status} />
                                    </td>

                                    <td>
                                        {canSubmitVerification(business)
                                            ? "Eligible"
                                            : "Not Eligible"}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            <section className="management-card">
                <div className="management-filters">
                    <div className="management-search">
                        <Search
                            size={17}
                            aria-hidden="true"
                            style={{
                                position: "absolute",
                                left: 12,
                                top: "50%",
                                transform: "translateY(-50%)",
                                color: "#718078",
                                pointerEvents: "none",
                            }}
                        />

                        <input
                            type="search"
                            className="form-control"
                            placeholder="Search requests or businesses..."
                            aria-label="Search verification requests"
                            maxLength={200}
                            value={filters.search}
                            onChange={event =>
                                changeFilter("search", event.target.value)
                            }
                        />
                    </div>

                    <select
                        className="form-select"
                        aria-label="Business"
                        value={filters.business_id}
                        onChange={event =>
                            changeFilter("business_id", event.target.value)
                        }
                    >
                        <option value="">All Businesses</option>

                        {businesses.map(item => (
                            <option key={item.id} value={item.id}>
                                {item.name_en}
                            </option>
                        ))}
                    </select>

                    <select
                        className="form-select"
                        aria-label="Verification status"
                        value={filters.status}
                        onChange={event =>
                            changeFilter("status", event.target.value)
                        }
                    >
                        <option value="">All Statuses</option>

                        {verificationStatuses.map(status => (
                            <option key={status} value={status}>
                                {formatLabel(status)}
                            </option>
                        ))}
                    </select>

                    <button
                        type="button"
                        className="management-secondary-btn"
                        onClick={reset}
                    >
                        <RotateCcw size={16} />
                        Reset
                    </button>

                    <button
                        type="button"
                        className="management-secondary-btn"
                        disabled={loading}
                        onClick={refresh}
                    >
                        Refresh
                    </button>
                </div>

                {error && (
                    <div className="alert alert-danger" role="alert">
                        {error}

                        <button
                            type="button"
                            className="management-secondary-btn ms-3"
                            onClick={refresh}
                        >
                            Retry
                        </button>
                    </div>
                )}

                <div className="table-responsive">
                    <table className="table management-table">
                        <thead>
                            <tr>
                                {[
                                    "ID",
                                    "Business",
                                    "Type",
                                    "Documents",
                                    "Status",
                                    "Submitted At",
                                    "Actions",
                                ].map(label => (
                                    <th key={label} scope="col">
                                        {label}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {loading || error || !pagination.data.length ? (
                                <tr>
                                    <td colSpan={7} className="text-center py-4 text-muted">
                                        {loading
                                            ? "Loading verification requests..."
                                            : error
                                                ? "Unable to load verification requests."
                                                : "No verification requests found."}
                                    </td>
                                </tr>
                            ) : pagination.data.map(item => (
                                <tr key={item.id}>
                                    <td>{item.id}</td>

                                    <td>{item.business?.name_en}</td>

                                    <td>{formatLabel(item.type)}</td>

                                    <td>{item.documents?.length ?? 0}</td>

                                    <td>
                                        <Badge value={item.status} />
                                    </td>

                                    <td>{formatDate(item.created_at)}</td>

                                    <td>
                                        <button
                                            type="button"
                                            className="management-action-btn"
                                            title="View Verification"
                                            aria-label="View Verification"
                                            onClick={() => setSelected(item)}
                                        >
                                            <Eye size={16} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="management-pagination">
                    <span>
                        Showing {pagination.from} to {pagination.to}
                        {" "}of {pagination.total} requests
                    </span>

                    <div className="d-flex align-items-center gap-2">
                        <button
                            type="button"
                            className="management-secondary-btn"
                            aria-label="Previous page"
                            disabled={
                                loading
                                || Boolean(error)
                                || pagination.current_page <= 1
                            }
                            onClick={() =>
                                setPage(pagination.current_page - 1)
                            }
                        >
                            <ChevronLeft size={17} />
                        </button>

                        <span className="management-current-page">
                            {pagination.current_page}
                        </span>

                        <button
                            type="button"
                            className="management-secondary-btn"
                            aria-label="Next page"
                            disabled={
                                loading
                                || Boolean(error)
                                || pagination.current_page >= pagination.last_page
                            }
                            onClick={() =>
                                setPage(pagination.current_page + 1)
                            }
                        >
                            <ChevronRight size={17} />
                        </button>
                    </div>
                </div>
            </section>

            {showForm && (
                <VerificationForm
                    businesses={businesses}
                    onClose={() => setShowForm(false)}
                    onSaved={saved}
                    onConflict={refresh}
                />
            )}

            {selected && (
                <VerificationDetails
                    verification={selected}
                    onClose={() => setSelected(null)}
                />
            )}
        </div>
    );
}