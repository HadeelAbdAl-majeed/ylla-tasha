import CompactDashboardTable from "../../components/management/CompactDashboardTable";
import { actionText, actionParams } from "../../utils/adminFinanceActionPresentation.mjs";
import useAdminCatalogLanguage from "../../hooks/useAdminCatalogLanguage";
import { catalogPageSize, catalogPageSizes } from "../../utils/adminCatalogRules.mjs";
import { useEffect, useRef, useState } from "react";

import {
    Wallet,
    CircleCheck,
    ArrowLeftRight,
    Eye,
    RotateCcw
} from "lucide-react";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";
import ManagementPagination from "../../components/management/ManagementPagination";

import {
    getEligibleSettlements,
    getSettlements,
    executeSettlement
} from "../../services/adminSettlementService";

import {
    settlementAmounts,
    settlementParams,
    canSettle
} from "../../utils/adminSettlementRules";

import {
    formatMoney,
    formatDate
} from "../../utils/adminPaymentRules";

import { getApiError } from "../../utils/management";

function AmountDetails({ amounts, language = "en" }) {
    const t=text=>actionText(language,text);
    return (
        <div className="row g-3 mb-3">
            {[
                ["Collected Payment", amounts?.gross],
                ["Platform Commission", amounts?.commission],
                ["Net Owner Earnings", amounts?.net]
            ].map(([label, value]) => (
                <div className="col-md-4" key={label}>
                    <div className="border rounded p-3 h-100">
                        <div className="text-muted small">{t(label)}</div>
                        <strong className="d-block mt-2">
                            {formatMoney(value)}
                        </strong>
                    </div>
                </div>
            ))}
        </div>
    );
}

function SettlementModal({
    record,
    history,
    sandbox,
    onClose,
    onSuccess, language = "en" }) {
    const t=text=>actionText(language,text);
    const [confirmed, setConfirmed] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [uncertain, setUncertain] = useState(false);

    const lock = useRef(false);

    const amounts = history
        ? record
        : settlementAmounts(
            record.amount,
            record.booking?.commission_amount
        );

    const bookingNumber = history
        ? record.booking_number
        : record.booking?.booking_number;

    const businessName = history
        ? record.business_name
        : record.booking?.availability_slot?.service?.business?.name_en;

    async function submit(event) {
        event.preventDefault();

        if (
            lock.current ||
            uncertain ||
            !canSettle(record, sandbox, confirmed)
        ) return;

        lock.current = true;
        setBusy(true);
        setError("");

        try {
            const result = await executeSettlement(record.booking_id);

            if (result?.settled !== true) {
                setUncertain(true);
                setError("Settlement result could not be verified. Refresh the history.");
                return;
            }

            onSuccess();
        } catch (requestError) {
            const status = requestError.response?.status;

            if (!status || status >= 500 || status === 409 || status === 404) {
                setUncertain(true);
                setError(
                    "The settlement may have changed or its outcome is uncertain. Close this window and refresh the records."
                );
            } else {
                setError(getApiError(
                    requestError,
                    "Unable to execute settlement."
                ));
            }
        } finally {
            lock.current = false;
            setBusy(false);
        }
    }

    return (
        <ManagementModal language={language}
            title={history ? t("Settlement Details") : t("Confirm Settlement")}
            large
            busy={busy}
            onClose={onClose}
        >
            <form onSubmit={submit}>
                <div className="modal-body">
                    <dl className="row">
                        {[
                            ["Booking", bookingNumber],
                            ["Business", businessName],
                            ["Payment ID", history ? record.payment_id : record.id],
                            ["Date", formatDate(history
                                ? record.created_at
                                : record.booking?.completed_at)]
                        ].map(([label, value]) => (
                            <div className="col-md-6 mb-3" key={label}>
                                <dt className="small text-muted">{t(label)}</dt>
                                <dd className="fw-semibold">{value ?? "—"}</dd>
                            </div>
                        ))}
                    </dl>

                    <AmountDetails language={language} amounts={amounts} />

                    {history && record.status === "review_required" && (
                        <div className="alert alert-warning">{t("Ledger reconciliation is required. Net earnings cannot be verified.")}</div>
                    )}

                    {!history && (
                        <>
                            <div className="alert alert-warning">{t("Sandbox operation. This records booking revenue and commission in the owner's wallet. No external bank transfer will occur.")}</div>

                            <div className="form-check">
                                <input
                                    id="confirm-settlement"
                                    type="checkbox"
                                    className="form-check-input"
                                    checked={confirmed}
                                    disabled={busy || uncertain}
                                    onChange={event =>
                                        setConfirmed(event.target.checked)}
                                />

                                <label
                                    className="form-check-label"
                                    htmlFor="confirm-settlement"
                                >{t("I confirm the collected amount, commission and net owner earnings.")}</label>
                            </div>
                        </>
                    )}

                    {error && (
                        <div className="alert alert-danger mt-3" role="alert">
                            {t(error)}
                        </div>
                    )}
                </div>

                <div className="modal-footer">
                    <button
                        type="button"
                        className="management-btn-secondary"
                        disabled={busy}
                        onClick={onClose}
                    >{t("Close")}</button>

                    {!history && (
                        <button
                            type="submit"
                            className="btn btn-success"
                            disabled={
                                busy || uncertain ||
                                !canSettle(record, sandbox, confirmed)
                            }
                        >
                            {busy ? t("Processing...") : t("Confirm Settlement")}
                        </button>
                    )}
                </div>
            </form>
        </ManagementModal>
    );
}

export default function AdminSettlements() {
    const { language }=useAdminCatalogLanguage();
    const [perPage,setPerPage]=useState(10);
    const t=text=>actionText(language,text);
    const [mode, setMode] = useState("eligible");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [selected, setSelected] = useState(null);
    const [version, setVersion] = useState(0);

    const history = mode === "history";

    useEffect(() => {
        const controller = new AbortController();

        const timer = setTimeout(async () => {
            try {
                const load = history
                    ? getSettlements
                    : getEligibleSettlements;

                const data = await load(
                    actionParams(settlementParams(search, page), perPage),
                    controller.signal
                );

                if (controller.signal.aborted) return;

                if (page > (data.data?.last_page ?? 1)) {
                    setPage(data.data.last_page);
                    return;
                }

                setResult(data);
                setLoading(false);
            } catch (requestError) {
                if (!controller.signal.aborted) {
                    setError(getApiError(
                        requestError,
                        "Unable to load settlements."
                    ));

                    setLoading(false);
                }
            }
        }, 350);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [history, search, page, version, perPage]);

    function refresh() {
        setLoading(true);
        setError("");
        setVersion(value => value + 1);
    }

    function changeMode(nextMode) {
        setMode(nextMode);
        setSearch("");
        setPage(1);
        setSelected(null);
        setResult(null);
        setSuccess("");
        refresh();
    }

    function handleSuccess() {
        changeMode("history");
        setSuccess("Settlement recorded. Review the ledger history.");
    }

    const pagination = result?.data;
    const records = pagination?.data ?? [];
    const stats = result?.statistics ?? {};
    const blocked = loading || Boolean(error);

    return (
        <div className="management-page" lang={language} dir={language==="ar"?"rtl":"ltr"}>
            <header className="dashboard-header">
                <div className="dashboard-header-content">
                    <span className="dashboard-welcome">{t("YLLA-TASHA ADMIN PORTAL")}</span>

                    <h1>{t("Settlements Management")}</h1>

                    <p>{t("Manage booking revenue, platform commissions and owner wallet settlements.")}</p>
                </div>
                
            </header>

            <div className="dashboard-statistics mb-4">
                <DashboardStatCard
                    label={history ? t("Recorded Settlements") : t("Eligible Settlements")}
                    value={blocked ? "—" : (
                        history ? stats.recorded ?? 0 : stats.eligible ?? 0
                    )}
                    icon={history ? CircleCheck : Wallet}
                    color="green"
                    description={t("Settlement records")}
                />
            </div>

            {success && (
                <div className="alert alert-success" role="status">
                    {t(success)}
                </div>
            )}

            <section className="dashboard-card mb-4">
                <div className="d-flex flex-wrap gap-2 mb-3">
                    <button
                        className={`btn ${!history ? "btn-success" : "btn-outline-success"}`}
                        aria-pressed={!history}
                        onClick={() => changeMode("eligible")}
                    >
                        <Wallet size={16} />{t("Eligible Settlements")}</button>

                    <button
                        className={`btn ${history ? "btn-success" : "btn-outline-success"}`}
                        aria-pressed={history}
                        onClick={() => changeMode("history")}
                    >
                        <ArrowLeftRight size={16} />{t("Settlement History")}</button>
                </div>

                {!history && (
                    <div className="alert alert-warning">{t("Only completed, checked-in bookings with eligible online payments are listed. Final eligibility is verified by the server.")}</div>
                )}

                {!history && result && result.sandbox !== true && (
                    <div className="alert alert-danger">{t("Settlement execution is disabled outside the sandbox.")}</div>
                )}

                <label htmlFor="settlement-search" className="form-label">{t("Search")}</label>

                <input
                    id="settlement-search"
                    className="form-control"
                    placeholder={t("Booking number, business or payment ID")}
                    maxLength={200}
                    value={search}
                    onChange={event => {
                        setSearch(event.target.value);
                        setPage(1);
                        setSuccess("");
                        refresh();
                    }}
                />

                <div className="d-flex gap-2 mt-3">
                    <button
                        className="management-btn-secondary"
                        onClick={() => {
                            setSearch("");
                            setPage(1);
                            refresh();
                        }}
                    >
                        <RotateCcw size={16} />{t("Reset")}</button>

                    <button
                        className="management-btn-secondary"
                        disabled={loading}
                        onClick={refresh}
                    >{t("Refresh")}</button>
                </div>
            </section>

            <section className="dashboard-card">
                <div className="mb-3">
                    <label className="form-label" htmlFor="adminsettlements-page-size">{t("Records per page")}</label>
                    <select className="form-select" id="adminsettlements-page-size" value={perPage} onChange={e=>{setPerPage(catalogPageSize(e.target.value));setPage(1);refresh();}}>
                        {catalogPageSizes.map(size=><option key={size} value={size}>{size}</option>)}
                    </select>
                    <p className="text-muted small mt-2">{t("Recorded values are not proof of real bank transfers.")}</p>
                </div>
                
                <h5 className="mb-3">
                    {history ? t("Settlement Records") : t("Eligible Bookings")}
                </h5>

                {error && (
                    <div className="alert alert-danger" role="alert">
                        {t(error)}
                    </div>
                )}

                <div className="table-responsive">
                    <CompactDashboardTable primaryColumns={[1, 3, 5, 6]} className="table management-table align-middle">
                        <thead>
                            <tr>
                                <th>{t("Booking")}</th>
                                <th>{t("Business")}</th>
                                <th>{t("Payment")}</th>
                                <th>{t("Collected")}</th>
                                <th>{t("Commission")}</th>
                                <th>{t("Net Earnings")}</th>
                                <th>{t("Status")}</th>
                                <th>{t("Actions")}</th>
                            </tr>
                        </thead>

                        <tbody>
                            {blocked || !records.length ? (
                                <tr>
                                    <td colSpan={8} className="text-center py-5">
                                        {loading
                                            ? t("Loading settlements...")
                                            : error
                                                ? t("Unable to load records.")
                                                : t("No settlements found.")}
                                    </td>
                                </tr>
                            ) : records.map(record => {
                                const amounts = history
                                    ? record
                                    : settlementAmounts(
                                        record.amount,
                                        record.booking?.commission_amount
                                    );

                                const status = history
                                    ? record.status
                                    : t("eligible");

                                return (
                                    <tr key={record.id}>
                                        <td>
                                            {history
                                                ? record.booking_number
                                                : record.booking?.booking_number}
                                        </td>

                                        <td>
                                            {history
                                                ? record.business_name
                                                : record.booking?.availability_slot?.service?.business?.name_en}
                                        </td>

                                        <td>
                                            #{history ? record.payment_id : record.id}
                                        </td>

                                        <td>{formatMoney(amounts?.gross)}</td>
                                        <td>{formatMoney(amounts?.commission)}</td>
                                        <td>{formatMoney(amounts?.net)}</td>

                                        <td>
                                            <span className={`badge ${
                                                status === "review_required"
                                                    ? "text-bg-warning"
                                                    : "text-bg-success"
                                            }`}>
                                                {t(status.replaceAll("_", " "))}
                                            </span>
                                        </td>

                                        <td>
                                            <button
                                                className="management-btn-secondary"
                                                disabled={
                                                    !history &&
                                                    !canSettle(
                                                        record,
                                                        result?.sandbox,
                                                        true
                                                    )
                                                }
                                                aria-label={history ? t("Settlement Details") : t("Confirm Settlement")}
                                                onClick={() => setSelected(record)}
                                            >
                                                {history
                                                    ? <Eye size={16} />
                                                    : <><Wallet size={16} />{t("Settle")}</>}
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </CompactDashboardTable>
                </div>

                {!blocked && (
                    <ManagementPagination language={language}
                        pagination={pagination}
                        loading={loading}
                        entity="settlements"
                        onChange={nextPage => {
                            setPage(nextPage);
                            setLoading(true);
                            setError("");
                        }}
                    />
                )}
            </section>

            {selected && (
                <SettlementModal language={language}
                    record={selected}
                    history={history}
                    sandbox={result?.sandbox === true}
                    onSuccess={handleSuccess}
                    onClose={() => {
                        setSelected(null);
                        refresh();
                    }}
                />
            )}
        </div>
    );
}
