import CompactDashboardTable from "../../components/management/CompactDashboardTable";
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
    X
} from "lucide-react";

import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";
import ManagementPagination from "../../components/management/ManagementPagination";
import useAdminCatalogLanguage from "../../hooks/useAdminCatalogLanguage";
import { catalogName, catalogPageSizes, catalogPageSize } from "../../utils/adminCatalogRules.mjs";
import { verificationText } from "../../utils/adminVerificationPresentation.mjs";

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

function notify(language, icon, text, target = document.body) {
    return Swal.fire({
        target,
        icon,
        title: verificationText(language, icon === "success" ? "Success" : "Error"),
        text: verificationText(language, text),
        confirmButtonColor: "#197653"
    });
}

function VerificationDetails({
    verification,
    onClose,
    onProcessed,
    onConflict,
    language
}) {
    const t = text => verificationText(language, text);
    const [processing, setProcessing] = useState(false);
    const [downloading, setDownloading] = useState(null);

    const documents = verification.documents ?? [];

    const busy = processing || downloading !== null;

    function modalTarget() {
        return document.querySelector(".modal.show") ??
            document.body;
    }

    const details = [
        [t("Request ID"), verification.id],
        [t("Applicant"), fullName(verification.user)],
        [t("Email"), verification.user?.email],
        [t("Phone"), verification.user?.phone],
        [t("Account Status"), t(formatLabel(verification.user?.status))],
        [t("Owner Status"), t(formatLabel(verification.user?.owner_status))],
        [t("Verification Type"), t(formatLabel(verification.type))],
        [t("Business"), catalogName(verification.business, language)],
        [t("Business Verification"), t(formatLabel(
            verification.business?.verification_status
        ))],
        [t("Request Status"), t(formatLabel(verification.status))],
        [t("Notes"), verification.notes],
        [t("Rejection Reason"), verification.rejection_reason],
        [t("Submitted At"), formatDate(verification.created_at)],
        [t("Reviewed By"), fullName(verification.reviewer)],
        [t("Reviewed At"), formatDate(verification.reviewed_at)]
    ];

    async function downloadDocument(documentId) {
        if (busy || !documents.some(item => item.id === documentId && item.file_available === true)) return;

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
            let message = t("Unable to download the document.");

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

            await notify(language, "error", message, modalTarget());
        } finally {
            setDownloading(null);
        }
    }

    async function handleDecisionError(error) {
        await notify(language, "error",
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
                title: t("Approve Verification?"),
                text: t("Confirm that you have reviewed the supporting documents."),
                icon: "question",
                showCancelButton: true,
                confirmButtonText: t("Yes, Approve"),
                cancelButtonText: t("Cancel"),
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

            await notify(language, "success", response.message);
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
                title: t("Reject Verification?"),
                input: "textarea",
                inputLabel: t("Rejection Reason"),
                inputPlaceholder: t("Enter the reason for rejection..."),
                inputAttributes: {
                    maxlength: "5000"
                },
                icon: "warning",
                showCancelButton: true,
                confirmButtonText: t("Yes, Reject"),
                cancelButtonText: t("Cancel"),
                confirmButtonColor: "#dc3545",
                reverseButtons: true,
                returnFocus: false,
                inputValidator: value =>
                    t(validateRejectionReason(value)) || undefined
            });

            if (!confirmation.isConfirmed) return;

            const reason = String(
                confirmation.value ?? ""
            ).trim();

            const validationError =
                validateRejectionReason(reason);

            if (validationError) {
                await notify(language, "error",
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

            await notify(language, "success", response.message);
        } catch (error) {
            await handleDecisionError(error);
        } finally {
            setProcessing(false);
        }
    }

    return (
        <ManagementModal
            language={language}
            title={t("Verification Details")}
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
                                key={t(label)}
                            >
                                <strong>{t(label)}</strong>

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
                            {t("Supporting Documents")}
                        </h6>

                        {isPending(verification) && !canApprove(verification) && (
                            <div className="alert alert-warning" role="status">{t(verification.type === "owner" ? "Owner verification requires identity and business registration. All files must be available." : "All supporting documents must be available before approval.")}</div>
                        )}
                        {!documents.length ? (
                            <p className="text-muted">
                                {t("No supporting documents uploaded.")}
                            </p>
                        ) : documents.map(item => (
                            <div
                                className="verification-document"
                                key={item.id}
                            >
                                <div className="d-flex align-items-center gap-2">
                                    <FileText size={18} />

                                    <span>
                                        {t(formatLabel(item.document_type))}
                                        {item.file_available !== true && <small className="text-danger d-block">{t("Missing file")}</small>}
                                    </span>
                                </div>

                                <button
                                    type="button"
                                    className="management-secondary-btn"
                                    disabled={busy || item.file_available !== true}
                                    onClick={() =>
                                        downloadDocument(item.id)
                                    }
                                >
                                    {downloading === item.id
                                        ? t("Downloading...")
                                        : t("Download")}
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
                            {t("Close")}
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
                                    {t("Reject")}
                                </button>

                                <button
                                    type="button"
                                    className="management-primary-btn"
                                    disabled={busy || !canApprove(verification)}
                                    onClick={approve}
                                >
                                    <Check size={17} />
                                    {t("Approve")}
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
    const { language } = useAdminCatalogLanguage();
    const t = text => verificationText(language, text);
    const [filters, setFilters] = useState(emptyFilters);
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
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
                    { ...makeFilterParams(filters, page), per_page: perPage },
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
    }, [filters, page, perPage, version]);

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
            await notify(language, "error",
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
            t("Total Requests"), "total", Shield,
            "green", t("All verification requests")
        ],
        [
            t("Pending Requests"), "pending", Clock,
            "gold", t("Awaiting admin review")
        ],
        [
            t("Approved Requests"), "approved", ShieldCheck,
            "green", t("Approved verifications")
        ],
        [
            t("Rejected Requests"), "rejected", ShieldX,
            "gold", t("Rejected verifications")
        ]
    ];

    return (
        <div
            id="verificationsManagement"
            className="management-page"
            lang={language}
            dir={language === "ar" ? "rtl" : "ltr"}
        >
            <header className="management-header">
                <div>
                    <h1>{t("Verification Management")}</h1>

                    <p>
                        {t("Review owner and business verification requests.")}
                    </p>
                </div>
                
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

            <section className="management-card">
                <div className="management-filters">
                    <select className="form-select" aria-label={t("Records per page")} value={perPage} onChange={event => { setPerPage(catalogPageSize(event.target.value)); setPage(1); setLoading(true); setError(""); }}>
                        {catalogPageSizes.map(size => <option key={size} value={size}>{size}</option>)}
                    </select>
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
                                pointerEvents: "none"
                            }}
                        />

                        <input
                            type="search"
                            className="form-control"
                            placeholder={t("Search applicant or business...")}
                            aria-label={t("Search applicant or business")}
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
                        aria-label={t("Verification type")}
                        value={filters.type}
                        onChange={event =>
                            changeFilter(
                                "type",
                                event.target.value
                            )
                        }
                    >
                        <option value="">{t("All Types")}</option>

                        {verificationTypes.map(type => (
                            <option
                                key={type.value}
                                value={type.value}
                            >
                                {t(type.label)}
                            </option>
                        ))}
                    </select>

                    <select
                        className="form-select"
                        aria-label={t("Verification status")}
                        value={filters.status}
                        onChange={event =>
                            changeFilter(
                                "status",
                                event.target.value
                            )
                        }
                    >
                        <option value="">{t("All Statuses")}</option>

                        {verificationStatuses.map(status => (
                            <option key={status} value={status}>
                                {t(formatLabel(status))}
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
                    <CompactDashboardTable primaryColumns={[1, 3, 5, 6]} className="table management-table">
                        <thead>
                            <tr>
                                {[
                                    t("ID"),
                                    t("Applicant"),
                                    t("Type"),
                                    t("Business"),
                                    t("Documents"),
                                    t("Status"),
                                    t("Submitted At"),
                                    t("Actions")
                                ].map(label => (
                                    <th key={label} scope="col">
                                        {t(label)}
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
                                            ? t("Loading verification requests...")
                                            : error
                                                ? t("Unable to load verification requests.")
                                                : t("No verification requests found.")}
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
                                        {t(formatLabel(verification.type))}
                                    </td>

                                    <td>
                                        {catalogName(verification.business, language) ?? "—"}
                                    </td>

                                    <td>
                                        {verification.documents_count ?? 0}
                                    </td>

                                    <td>
                                        <span className={
                                            `management-badge ${badgeColor(verification.status)}`
                                        }>
                                            {t(formatLabel(verification.status))}
                                        </span>
                                    </td>

                                    <td>
                                        {formatDate(verification.created_at)}
                                    </td>

                                    <td>
                                        <button
                                            type="button"
                                            className="management-action-btn"
                                            title={t("Review Verification")}
                                            aria-label={t("Review Verification")}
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
                    </CompactDashboardTable>
                </div>

                <ManagementPagination pagination={pagination} loading={loading || Boolean(error)} onChange={changePage} language={language} entity="requests" />
            </section>

            {selected && (
                <VerificationDetails
                    language={language}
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
