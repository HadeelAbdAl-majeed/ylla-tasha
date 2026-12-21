import { useEffect, useState } from "react";

import {
    Shield,
    ShieldCheck,
    ShieldX,
    Clock,
    Search,
    RotateCcw,
    User,
    Eye,
    FileText,
    Check,
    X,
    ChevronLeft,
    ChevronRight
} from "lucide-react";

import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";

import {
    getVerifications,
    getVerification,
    approveVerification,
    rejectVerification,
    downloadVerificationDocument
} from "../../services/adminVerificationService";

import { getApiError } from "../../utils/management";

import {
    emptyFilters,
    verificationTypes,
    verificationStatuses,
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
} from "../../utils/verificationRules";

function notify(icon, text, target = document.body) {
    return Swal.fire({
        target,
        icon,
        title: icon === "success" ? "Success" : "Error",
        text,
        confirmButtonColor: "#197653"
    });
}

function VerificationDetails({
    verification,
    onClose,
    onProcessed,
    onConflict
}) {
    const [processing, setProcessing] = useState(false);
    const [downloading, setDownloading] = useState(null);

    const documents = verification.documents ?? [];

    const busy = processing || downloading !== null;

    function modalTarget() {
        return document.querySelector(".modal.show") ??
            document.body;
    }

    const details = [
        ["Request ID", verification.id],
        ["Applicant", fullName(verification.user)],
        ["Email", verification.user?.email],
        ["Phone", verification.user?.phone],
        ["Account Status", formatLabel(verification.user?.status)],
        ["Owner Status", formatLabel(verification.user?.owner_status)],
        ["Verification Type", formatLabel(verification.type)],
        ["Business", verification.business?.name_en],
        ["Business Verification", formatLabel(
            verification.business?.verification_status
        )],
        ["Request Status", formatLabel(verification.status)],
        ["Notes", verification.notes],
        ["Rejection Reason", verification.rejection_reason],
        ["Submitted At", formatDate(verification.created_at)],
        ["Reviewed By", fullName(verification.reviewer)],
        ["Reviewed At", formatDate(verification.reviewed_at)]
    ];

    async function downloadDocument(documentId) {
        if (busy) return;

        setDownloading(documentId);

        try {
            const response = await downloadVerificationDocument(
                verification.id,
                documentId
            );

            const filename = documentFilename(
                response.headers["content-disposition"],
                documentId
            );

            const url = URL.createObjectURL(response.data);

            const link = document.createElement("a");

            link.href = url;
            link.download = filename;

            document.body.appendChild(link);

            try {
                link.click();
            } finally {
                link.remove();

                setTimeout(() => {
                    URL.revokeObjectURL(url);
                }, 1000);
            }
        } catch (error) {
            let message = "Unable to download the document.";

            if (error.response?.data instanceof Blob) {
                try {
                    const data = JSON.parse(
                        await error.response.data.text()
                    );

                    message = data.message ?? message;
                } catch {
                    // Keep fallback message.
                }
            } else {
                message = getApiError(error);
            }

            await notify("error", message, modalTarget());
        } finally {
            setDownloading(null);
        }
    }

    async function handleDecisionError(error) {
        await notify(
            "error",
            getApiError(error),
            modalTarget()
        );

        if (error.response?.status === 409) {
            onConflict();
        }
    }

    async function approve() {
        if (busy || !canApprove(verification)) return;

        setProcessing(true);

        try {
            const confirmation = await Swal.fire({
                target: modalTarget(),
                title: "Approve Verification?",
                text: "Confirm that you have reviewed the supporting documents.",
                icon: "question",
                showCancelButton: true,
                confirmButtonText: "Yes, Approve",
                cancelButtonText: "Cancel",
                confirmButtonColor: "#197653",
                reverseButtons: true,
                focusCancel: true,
                returnFocus: false
            });

            if (!confirmation.isConfirmed) return;

            const response = await approveVerification(
                verification.id
            );

            onProcessed();

            await notify("success", response.message);
        } catch (error) {
            await handleDecisionError(error);
        } finally {
            setProcessing(false);
        }
    }

    async function reject() {
        if (busy || !canReject(verification)) return;

        setProcessing(true);

        try {
            const confirmation = await Swal.fire({
                target: modalTarget(),
                title: "Reject Verification?",
                input: "textarea",
                inputLabel: "Rejection Reason",
                inputPlaceholder: "Enter the reason for rejection...",
                inputAttributes: {
                    maxlength: "5000"
                },
                icon: "warning",
                showCancelButton: true,
                confirmButtonText: "Yes, Reject",
                cancelButtonText: "Cancel",
                confirmButtonColor: "#dc3545",
                reverseButtons: true,
                returnFocus: false,
                inputValidator: value =>
                    validateRejectionReason(value) || undefined
            });

            if (!confirmation.isConfirmed) return;

            const reason = String(
                confirmation.value ?? ""
            ).trim();

            const validationError =
                validateRejectionReason(reason);

            if (validationError) {
                await notify(
                    "error",
                    validationError,
                    modalTarget()
                );

                return;
            }

            const response = await rejectVerification(
                verification.id,
                reason
            );

            onProcessed();

            await notify("success", response.message);
        } catch (error) {
            await handleDecisionError(error);
        } finally {
            setProcessing(false);
        }
    }

    return (
        <ManagementModal
            title="Verification Details"
            onClose={onClose}
            busy={busy}
            large
        >
            {close => (
                <>
                    <div className="modal-body">
                        {details.map(([label, value]) => (
                            <div
                                className="management-detail-row"
                                key={label}
                            >
                                <strong>{label}</strong>

                                <span style={{
                                    overflowWrap: "anywhere",
                                    whiteSpace: "pre-wrap"
                                }}>
                                    {value == null || value === ""
                                        ? "—"
                                        : String(value)}
                                </span>
                            </div>
                        ))}

                        <hr className="my-4" />

                        <h6 className="verification-section-title">
                            Supporting Documents
                        </h6>

                        {!documents.length ? (
                            <p className="text-muted">
                                No supporting documents uploaded.
                            </p>
                        ) : documents.map(item => (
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

                                <button
                                    type="button"
                                    className="management-secondary-btn"
                                    disabled={busy}
                                    onClick={() =>
                                        downloadDocument(item.id)
                                    }
                                >
                                    {downloading === item.id
                                        ? "Downloading..."
                                        : "Download"}
                                </button>
                            </div>
                        ))}
                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            className="management-secondary-btn"
                            disabled={busy}
                            onClick={close}
                        >
                            Close
                        </button>

                        {isPending(verification) && (
                            <>
                                <button
                                    type="button"
                                    className="verification-reject-btn"
                                    disabled={busy || !canReject(verification)}
                                    onClick={reject}
                                >
                                    <X size={17} />
                                    Reject
                                </button>

                                <button
                                    type="button"
                                    className="management-primary-btn"
                                    disabled={busy || !canApprove(verification)}
                                    onClick={approve}
                                >
                                    <Check size={17} />
                                    Approve
                                </button>
                            </>
                        )}
                    </div>
                </>
            )}
        </ManagementModal>
    );
}

export default function AdminVerifications() {
    const [filters, setFilters] = useState(emptyFilters);
    const [page, setPage] = useState(1);
    const [version, setVersion] = useState(0);
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selected, setSelected] = useState(null);
    const [detailsLoading, setDetailsLoading] = useState(false);

    useEffect(() => {
        const controller = new AbortController();

        async function load() {
            try {
                const response = await getVerifications(
                    makeFilterParams(filters, page),
                    controller.signal
                );

                if (controller.signal.aborted) return;

                const lastPage = Math.max(
                    1,
                    response.data.last_page
                );

                if (page > lastPage) {
                    setPage(lastPage);
                    return;
                }

                setResult(response);
                setError("");
                setLoading(false);
            } catch (requestError) {
                if (controller.signal.aborted) return;

                setError(getApiError(requestError));
                setLoading(false);
            }
        }

        const timer = setTimeout(load, 350);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [filters, page, version]);

    function changeFilter(name, value) {
        setFilters(previous => ({
            ...previous,
            [name]: value
        }));

        setPage(1);
        setLoading(true);
        setError("");
    }

    function reset() {
        setFilters({ ...emptyFilters });
        setPage(1);
        setLoading(true);
        setError("");
    }

    function refresh() {
        setLoading(true);
        setError("");
        setVersion(previous => previous + 1);
    }

    function changePage(nextPage) {
        setLoading(true);
        setError("");
        setPage(nextPage);
    }

    function processed() {
        setSelected(null);
        refresh();
    }

    async function openDetails(id) {
        if (detailsLoading) return;

        setDetailsLoading(true);

        try {
            const verification = await getVerification(id);

            setSelected(verification);
        } catch (requestError) {
            await notify(
                "error",
                getApiError(requestError)
            );
        } finally {
            setDetailsLoading(false);
        }
    }

    const statistics = result?.statistics ?? {};
    const pagination = result?.data;
    const verifications = pagination?.data ?? [];

    const cards = [
        [
            "Total Requests", "total", Shield,
            "green", "All verification requests"
        ],
        [
            "Pending Requests", "pending", Clock,
            "gold", "Awaiting admin review"
        ],
        [
            "Approved Requests", "approved", ShieldCheck,
            "green", "Approved verifications"
        ],
        [
            "Rejected Requests", "rejected", ShieldX,
            "gold", "Rejected verifications"
        ]
    ];

    return (
        <div
            id="verificationsManagement"
            className="management-page"
        >
            <header className="management-header">
                <div>
                    <h1>Verification Management</h1>

                    <p>
                        Review owner and business verification requests.
                    </p>
                </div>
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
                                pointerEvents: "none"
                            }}
                        />

                        <input
                            type="search"
                            className="form-control"
                            placeholder="Search applicant or business..."
                            aria-label="Search applicant or business"
                            maxLength={200}
                            value={filters.search}
                            onChange={event =>
                                changeFilter(
                                    "search",
                                    event.target.value
                                )
                            }
                        />
                    </div>

                    <select
                        className="form-select"
                        aria-label="Verification type"
                        value={filters.type}
                        onChange={event =>
                            changeFilter(
                                "type",
                                event.target.value
                            )
                        }
                    >
                        <option value="">All Types</option>

                        {verificationTypes.map(type => (
                            <option
                                key={type.value}
                                value={type.value}
                            >
                                {type.label}
                            </option>
                        ))}
                    </select>

                    <select
                        className="form-select"
                        aria-label="Verification status"
                        value={filters.status}
                        onChange={event =>
                            changeFilter(
                                "status",
                                event.target.value
                            )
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
                                    "Applicant",
                                    "Type",
                                    "Business",
                                    "Documents",
                                    "Status",
                                    "Submitted At",
                                    "Actions"
                                ].map(label => (
                                    <th key={label} scope="col">
                                        {label}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {loading || error || !verifications.length ? (
                                <tr>
                                    <td
                                        colSpan={8}
                                        className="text-center py-4 text-muted"
                                    >
                                        {loading
                                            ? "Loading verification requests..."
                                            : error
                                                ? "Unable to load verification requests."
                                                : "No verification requests found."}
                                    </td>
                                </tr>
                            ) : verifications.map(verification => (
                                <tr key={verification.id}>
                                    <td>{verification.id}</td>

                                    <td>
                                        <div className="management-user">
                                            <div className="management-avatar">
                                                <User size={18} />
                                            </div>

                                            <div>
                                                <strong>
                                                    {fullName(verification.user)}
                                                </strong>

                                                <small>
                                                    {verification.user?.email ?? "—"}
                                                </small>
                                            </div>
                                        </div>
                                    </td>

                                    <td>
                                        {formatLabel(verification.type)}
                                    </td>

                                    <td>
                                        {verification.business?.name_en ?? "—"}
                                    </td>

                                    <td>
                                        {verification.documents_count ?? 0}
                                    </td>

                                    <td>
                                        <span className={
                                            `management-badge ${badgeColor(verification.status)}`
                                        }>
                                            {formatLabel(verification.status)}
                                        </span>
                                    </td>

                                    <td>
                                        {formatDate(verification.created_at)}
                                    </td>

                                    <td>
                                        <button
                                            type="button"
                                            className="management-action-btn"
                                            title="Review Verification"
                                            aria-label="Review Verification"
                                            disabled={detailsLoading}
                                            onClick={() =>
                                                openDetails(verification.id)
                                            }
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
                        Showing {pagination?.from ?? 0}–
                        {pagination?.to ?? 0} of{" "}
                        {pagination?.total ?? 0} requests
                    </span>

                    <div className="d-flex align-items-center gap-2">
                        <button
                            type="button"
                            className="management-secondary-btn"
                            aria-label="Previous page"
                            disabled={loading || Boolean(error) || page <= 1}
                            onClick={() => changePage(page - 1)}
                        >
                            <ChevronLeft size={17} />
                        </button>

                        <span className="management-current-page">
                            {page}
                        </span>

                        <button
                            type="button"
                            className="management-secondary-btn"
                            aria-label="Next page"
                            disabled={
                                loading ||
                                Boolean(error) ||
                                page >= (pagination?.last_page ?? 1)
                            }
                            onClick={() => changePage(page + 1)}
                        >
                            <ChevronRight size={17} />
                        </button>
                    </div>
                </div>
            </section>

            {selected && (
                <VerificationDetails
                    key={selected.id}
                    verification={selected}
                    onClose={() => setSelected(null)}
                    onProcessed={processed}
                    onConflict={processed}
                />
            )}
        </div>
    );
}