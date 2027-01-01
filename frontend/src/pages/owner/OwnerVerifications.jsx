import CompactDashboardTable from "../../components/management/CompactDashboardTable";
import { useEffect, useRef, useState } from "react";
import { useOwnerLanguage } from "../../hooks/useOwnerLanguage";
import { Link } from "react-router-dom";
import {
    verificationText, verificationLabel, verificationBusinessName,
    verificationDate, verificationEligibility, latestRejection,
} from "../../utils/ownerVerificationPresentation";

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
    validateVerificationDocument,
    verificationStatistics,
    filterVerifications,
    paginateVerifications,
} from "../../utils/ownerVerificationRules";

import {
    badgeColor,
    verificationStatuses,
} from "../../utils/verificationRules";

import { getApiError } from "../../utils/management";

const emptyFilters = {
    search: "",
    status: "",
    business_id: "",
};

function Badge({ value, ar }) {
    return (
        <span className={`management-badge ${badgeColor(value)}`}>
            {verificationLabel(value, ar)}
        </span>
    );
}

function VerificationForm({
    businesses,
    records,
    initialBusinessId,
    refreshing,
    ar,
    t,
    onClose,
    onSaved,
    onConflict,
}) {
    const [businessId, setBusinessId] = useState(() => String(initialBusinessId ?? ""));
    const [form, setForm] = useState({
        document_type: "",
        document: null,
        notes: "",
    });

    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const lock = useRef(false);

    const eligible = businesses.filter(canSubmitVerification);
    const selectedBusiness = eligible.find(item => String(item.id) === businessId);
    const documentError = form.document ? validateVerificationDocument(form.document) : "";
    const rejection = latestRejection(records, selectedBusiness);

    function change(name, value) {
        setForm(previous => ({
            ...previous,
            [name]: value,
        }));

        setError("");
    }

    async function submit(event) {
        event.preventDefault();

        if (lock.current || refreshing) return;

        const business = selectedBusiness;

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
            title={t("Submit Verification Request")}
            onClose={onClose}
            busy={busy}
            large
        >
            {close => (
                <form onSubmit={submit} dir={ar ? "rtl" : "ltr"}>
                    <div className="modal-body">
                        {error && (
                            <div className="alert alert-danger" role="alert">
                                {t(error)}
                            </div>
                        )}

                        <div className="alert alert-info">
                            {t("Submit a valid supporting document. Your request will be reviewed by an administrator.")}
                            <div className="small mt-1">{t("Your document is uploaded privately for verification review.")}</div>
                        </div>

                        {refreshing && <p className="small text-muted" role="status">{t("Refreshed eligibility is required before submitting.")}</p>}
                        <fieldset disabled={busy || refreshing}>
                            <div className="mb-3">
                                <label
                                    htmlFor="verification-business"
                                    className="form-label"
                                >
                                    {t("Business *")}
                                </label>

                                <select
                                    id="verification-business"
                                    className="form-select"
                                    value={businessId}
                                    required
                                    onChange={event => {
                                        setBusinessId(event.target.value);
                                        setError("");
                                    }}
                                >
                                    <option value="">
                                        {t("Select Business")}
                                    </option>

                                    {eligible.map(item => (
                                        <option key={item.id} value={item.id}>
                                            {verificationBusinessName(item, ar)}
                                        </option>
                                    ))}
                                </select>

                                {!eligible.length && (
                                    <p className="small text-muted mt-2">
                                        {t("No businesses are eligible for verification.")}
                                    </p>
                                )}
                            </div>

                            {rejection?.rejection_reason && (
                                <div className="alert alert-warning" role="note">
                                    <strong>{t("Previous rejection reason")}</strong>
                                    <div className="mt-1" style={{ overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}>{rejection.rejection_reason}</div>
                                </div>
                            )}

                            <div className="mb-3">
                                <label
                                    htmlFor="verification-document-type"
                                    className="form-label"
                                >
                                    {t("Document Type *")}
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
                                        {t("Select Document Type")}
                                    </option>

                                    {documentTypes.map(type => (
                                        <option key={type} value={type}>
                                            {verificationLabel(type, ar)}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="mb-3">
                                <label
                                    htmlFor="verification-document"
                                    className="form-label"
                                >
                                    {t("Supporting Document *")}
                                </label>

                                <input
                                    id="verification-document"
                                    type="file"
                                    className="form-control"
                                    accept=".pdf,.jpg,.jpeg,.png"
                                    aria-describedby="verification-file-help"
                                    aria-invalid={Boolean(documentError)}
                                    required
                                    onChange={event =>
                                        change(
                                            "document",
                                            event.target.files?.[0] ?? null
                                        )
                                    }
                                />

                                <small id="verification-file-help" className="text-muted">
                                    {t("PDF, JPG, JPEG or PNG. Maximum 5 MB.")}
                                </small>
                                {documentError && <div className="text-danger small mt-1" role="alert">{t(documentError)}</div>}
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
                                    {t("Additional Notes")}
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
                            {t("Cancel")}
                        </button>

                        <button
                            type="submit"
                            className="management-primary-btn"
                            disabled={busy || refreshing || !selectedBusiness || !form.document_type || !form.document || Boolean(documentError)}
                        >
                            <Upload size={17} />
                            {t(busy ? "Submitting..." : "Submit Request")}
                        </button>
                    </div>
                </form>
            )}
        </ManagementModal>
    );
}

function VerificationDetails({ verification, ar, t, canResubmit, onResubmit, onClose }) {
    const details = [
        ["Request ID", verification.id],
        ["Business", verificationBusinessName(verification.business, ar)],
        ["Verification Type", verificationLabel(verification.type, ar)],
        ["Request Status", verificationLabel(verification.status, ar)],
        ["Current Business Verification", verificationLabel(
            verification.business?.verification_status, ar
        )],
        ["Notes", verification.notes],
        ["Rejection Reason", verification.rejection_reason],
        ["Submitted At", verificationDate(verification.created_at, ar)],
        ["Reviewed At", verificationDate(verification.reviewed_at, ar)],
    ];

    return (
        <ManagementModal
            title={t("Verification Details")}
            onClose={onClose}
            large
        >
            {close => (
                <>
                    <div className="modal-body" dir={ar ? "rtl" : "ltr"}>
                        {verification.status === "rejected" && (
                            <div className="alert alert-warning">
                                {t("Review the rejection reason before submitting another verification request.")}
                            </div>
                        )}

                        {verification.status === "pending" && <div className="alert alert-info">{t("This request is under review.")}</div>}
                        {verification.status === "approved" && <div className="alert alert-success">{t("This request has been approved.")}</div>}
                        {verification.status === "cancelled" && <div className="alert alert-info">{t("This request was cancelled.")}</div>}

                        {details.map(([label, value]) => (
                            <div
                                className="management-detail-row"
                                key={label}
                            >
                                <strong>{t(label)}</strong>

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
                            {t("Supporting Documents")}
                        </h6>

                        {!verification.documents?.length ? (
                            <p className="text-muted">
                                {t("No supporting documents found.")}
                            </p>
                        ) : verification.documents.map(item => (
                            <div
                                className="verification-document"
                                key={item.id}
                            >
                                <div className="d-flex align-items-center gap-2">
                                    <FileText size={18} />

                                    <span>
                                        {verificationLabel(item.document_type, ar)}
                                    </span>
                                </div>

                                <small>
                                    {verificationDate(item.created_at, ar)}
                                </small>
                            </div>
                        ))}
                    </div>

                    <div className="modal-footer" dir={ar ? "rtl" : "ltr"}>
                        {canResubmit && (
                            <button type="button" className="management-primary-btn" onClick={onResubmit}>
                                {t("Resubmit Request")}
                            </button>
                        )}
                        <button
                            type="button"
                            className="management-secondary-btn"
                            onClick={close}
                        >
                            {t("Close")}
                        </button>
                    </div>
                </>
            )}
        </ManagementModal>
    );
}

export default function OwnerVerifications() {
    const { ar } = useOwnerLanguage();
    const t = value => verificationText(ar, value);
    const [result, setResult] = useState(null);
    const [filters, setFilters] = useState(emptyFilters);
    const [page, setPage] = useState(1);
    const [version, setVersion] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [formTarget, setFormTarget] = useState(null);
    const [selected, setSelected] = useState(null);
    const historyRef = useRef(null);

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

    function openForm(businessId = "") {
        setNotice("");
        setSelected(null);
        setFormTarget(String(businessId));
    }

    function viewHistory(businessId) {
        setFilters({ ...emptyFilters, business_id: String(businessId) });
        setPage(1);
        historyRef.current?.scrollIntoView({ block: "start" });
    }

    function saved(message) {
        setFormTarget(null);
        setNotice(message || "Verification request submitted.");
        setPage(1);
        refresh();
    }

    const businesses = result?.businesses ?? [];
    const records = result?.records ?? [];

    const statistics = result && !loading && !error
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
            dir={ar ? "rtl" : "ltr"}
        >
            <header className="management-header">
                <div>
                    <h1>{t("Business Verifications")}</h1>

                    <p>
                        {t("Verify your businesses and track verification requests.")}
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
                    onClick={() => openForm()}
                >
                    <Plus size={18} />
                    {t("New Request")}
                </button>
            </header>

            <div className="dashboard-statistics">
                {cards.map(([label, key, Icon, color, description]) => (
                    <DashboardStatCard
                        key={key}
                        label={t(label)}
                        value={statistics[key]}
                        icon={Icon}
                        color={color}
                        description={t(description)}
                    />
                ))}
            </div>

            {notice && (
                <div className="alert alert-success" role="status">
                    {t(notice)}
                </div>
            )}

            {!loading && !error && !businesses.some(canSubmitVerification) && (
                <div className="alert alert-info">
                    {t(businesses.length
                        ? "None of your businesses currently require a new verification request."
                        : "Create a business before submitting a verification request.")}
                    {!businesses.length && (
                        <Link to="/owner/businesses" className="management-secondary-btn ms-2">{t("Create Business")}</Link>
                    )}
                </div>
            )}

            <section className="management-card mb-4">
                <div className="p-3">
                    <h6 className="fw-bold mb-0">
                        {t("Business Verification Status")}
                    </h6>
                </div>

                <div className="table-responsive">
                    <table className="table management-table" aria-busy={loading}>
                        <thead>
                            <tr>
                                <th scope="col">{t("Business")}</th>
                                <th scope="col">{t("Business Status")}</th>
                                <th scope="col">{t("Verification Status")}</th>
                                <th scope="col">{t("Eligibility")}</th>
                                <th scope="col">{t("Actions")}</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading || error || !businesses.length ? (
                                <tr>
                                    <td colSpan={5} className="text-center py-4 text-muted">
                                        {t(loading
                                            ? "Loading businesses..."
                                            : error
                                                ? "Unable to load businesses."
                                                : "No businesses found.")}
                                    </td>
                                </tr>
                            ) : businesses.map(business => (
                                <tr key={business.id}>
                                    <td>{verificationBusinessName(business, ar)}</td>

                                    <td>
                                        <Badge value={business.status} ar={ar} />
                                    </td>

                                    <td>
                                        <Badge value={business.verification_status} ar={ar} />
                                    </td>

                                    <td>
                                        <span className={canSubmitVerification(business) ? "text-success fw-semibold" : "text-muted"}>
                                            {t(verificationEligibility(business))}
                                        </span>
                                    </td>
                                    <td>
                                        <div className="d-flex flex-wrap gap-2">
                                            {canSubmitVerification(business) && (
                                                <button type="button" className="management-primary-btn"
                                                    aria-label={t(business.verification_status === "rejected" ? "Resubmit Request" : "Submit Request") + ": " + verificationBusinessName(business, ar)}
                                                    onClick={() => openForm(business.id)}>
                                                    {t(business.verification_status === "rejected" ? "Resubmit Request" : "Submit Request")}
                                                </button>
                                            )}
                                            <button type="button" className="management-secondary-btn"
                                                aria-label={t("View requests") + ": " + verificationBusinessName(business, ar)}
                                                onClick={() => viewHistory(business.id)}>
                                                <Eye size={16} /> {t("View requests")}
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            <section className="management-card" ref={historyRef}>
                <div className="p-3">
                    <h6 className="fw-bold mb-0">{t("Verification requests")}</h6>
                </div>
                <div className="management-filters">
                    <div className="management-search">
                        <Search
                            size={17}
                            aria-hidden="true"
                            style={{
                                position: "absolute",
                                insetInlineStart: 12,
                                top: "50%",
                                transform: "translateY(-50%)",
                                color: "#718078",
                                pointerEvents: "none",
                            }}
                        />

                        <input
                            type="search"
                            className="form-control"
                            placeholder={t("Search requests or businesses...")}
                            aria-label={t("Search verification requests")}
                            maxLength={200}
                            value={filters.search}
                            onChange={event =>
                                changeFilter("search", event.target.value)
                            }
                        />
                    </div>

                    <select
                        className="form-select"
                        aria-label={t("Business")}
                        value={filters.business_id}
                        onChange={event =>
                            changeFilter("business_id", event.target.value)
                        }
                    >
                        <option value="">{t("All Businesses")}</option>

                        {businesses.map(item => (
                            <option key={item.id} value={item.id}>
                                {verificationBusinessName(item, ar)}
                            </option>
                        ))}
                    </select>

                    <select
                        className="form-select"
                        aria-label={t("Verification status")}
                        value={filters.status}
                        onChange={event =>
                            changeFilter("status", event.target.value)
                        }
                    >
                        <option value="">{t("All Statuses")}</option>

                        {verificationStatuses.map(status => (
                            <option key={status} value={status}>
                                {verificationLabel(status, ar)}
                            </option>
                        ))}
                    </select>

                    <button
                        type="button"
                        className="management-secondary-btn"
                        onClick={reset}
                    >
                        <RotateCcw size={16} />
                        {t("Reset")}
                    </button>

                    <button
                        type="button"
                        className="management-secondary-btn"
                        disabled={loading}
                        onClick={refresh}
                    >
                        {t("Refresh")}
                    </button>
                </div>

                {error && (
                    <div className="alert alert-danger" role="alert">
                        {t(error)}

                        <button
                            type="button"
                            className="management-secondary-btn ms-3"
                            onClick={refresh}
                        >
                            {t("Retry")}
                        </button>
                    </div>
                )}

                <div className="table-responsive">
                    <CompactDashboardTable primaryColumns={[1, 2, 4, 5]} className="table management-table" aria-busy={loading}>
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
                                        {t(label)}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {loading || error || !pagination.data.length ? (
                                <tr>
                                    <td colSpan={7} className="text-center py-4 text-muted">
                                        {t(loading
                                            ? "Loading verification requests..."
                                            : error
                                                ? "Unable to load verification requests."
                                                : "No verification requests found.")}
                                    </td>
                                </tr>
                            ) : pagination.data.map(item => (
                                <tr key={item.id}>
                                    <td>{item.id}</td>

                                    <td>{verificationBusinessName(item.business, ar)}</td>

                                    <td>{verificationLabel(item.type, ar)}</td>

                                    <td>{item.documents?.length ?? 0}</td>

                                    <td>
                                        <Badge value={item.status} ar={ar} />
                                    </td>

                                    <td>{verificationDate(item.created_at, ar)}</td>

                                    <td>
                                        <button
                                            type="button"
                                            className="management-action-btn"
                                            title={t("View Verification")}
                                            aria-label={t("View Verification")}
                                            onClick={() => setSelected(item)}
                                        >
                                            <Eye size={16} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </CompactDashboardTable>
                </div>

                <div className="management-pagination">
                    <span aria-live="polite">
                        {loading ? t("Loading...") : error ? t("Unable to load") : ar
                            ? `عرض ${pagination.from} إلى ${pagination.to} من ${pagination.total} طلب`
                            : `Showing ${pagination.from} to ${pagination.to} of ${pagination.total} requests`}
                    </span>

                    <div className="d-flex align-items-center gap-2">
                        <button
                            type="button"
                            className="management-secondary-btn"
                            aria-label={t("Previous page")}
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
                            aria-label={t("Next page")}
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

            {formTarget !== null && (
                <VerificationForm
                    key={formTarget}
                    businesses={businesses}
                    records={records}
                    ar={ar}
                    t={t}
                    initialBusinessId={formTarget}
                    refreshing={loading || Boolean(error)}
                    onClose={() => setFormTarget(null)}
                    onSaved={saved}
                    onConflict={refresh}
                />
            )}

            {selected && (
                <VerificationDetails
                    verification={selected}
                    ar={ar}
                    t={t}
                    canResubmit={!loading && !error && selected.status === "rejected"
                        && businesses.some(item => String(item.id) === String(selected.business_id) && canSubmitVerification(item))}
                    onResubmit={() => openForm(selected.business_id)}
                    onClose={() => setSelected(null)}
                />
            )}
        </div>
    );
}
