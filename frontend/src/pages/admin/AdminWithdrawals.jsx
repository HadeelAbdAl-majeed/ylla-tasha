import CompactDashboardTable from "../../components/management/CompactDashboardTable";
import { actionText, actionParams } from "../../utils/adminFinanceActionPresentation.mjs";
import useAdminCatalogLanguage from "../../hooks/useAdminCatalogLanguage";
import { catalogPageSize, catalogPageSizes } from "../../utils/adminCatalogRules.mjs";
import { useEffect, useState } from "react";

import {
    Wallet,
    Clock,
    CircleCheck,
    CircleX,
    Eye,
    RotateCcw
} from "lucide-react";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementPagination from "../../components/management/ManagementPagination";
import AdminWithdrawalModal from "../../components/management/AdminWithdrawalModal";

import {
    getAdminWithdrawals
} from "../../services/adminWithdrawalService";

import {
    withdrawalStatuses,
    withdrawalMethods,
    emptyWithdrawalFilters,
    makeWithdrawalParams,
    validateWithdrawalDates,
    personName,
    withdrawalBadge,
    canDecideWithdrawal,
    withdrawalLedgerStatus
} from "../../utils/adminWithdrawalRules";

import {
    formatMoney,
    formatDate,
    formatLabel as rawLabel
} from "../../utils/adminPaymentRules";

import { getApiError } from "../../utils/management";

export default function AdminWithdrawals() {
    const { language }=useAdminCatalogLanguage();
    const [perPage,setPerPage]=useState(10);
    const t=text=>actionText(language,text);
    const [filters, setFilters] = useState(emptyWithdrawalFilters);
    const [page, setPage] = useState(1);
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [selected, setSelected] = useState(null);
    const [version, setVersion] = useState(0);

    const dateError = validateWithdrawalDates(
        filters.date_from,
        filters.date_to
    );

    useEffect(() => {
        if (dateError) return;

        const controller = new AbortController();

        const timer = setTimeout(async () => {
            try {
                const data = await getAdminWithdrawals(
                    actionParams(makeWithdrawalParams(filters, page), perPage),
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
                        "Unable to load withdrawals."
                    ));

                    setLoading(false);
                }
            }
        }, 350);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [filters, page, version, dateError, perPage]);

    function refresh() {
        setLoading(true);
        setError("");
        setVersion(value => value + 1);
    }

    function changeFilter(key, value) {
        setFilters(previous => ({
            ...previous,
            [key]: value
        }));

        setPage(1);
        setSuccess("");
        refresh();
    }

    function reset() {
        setFilters({ ...emptyWithdrawalFilters });
        setPage(1);
        setSuccess("");
        refresh();
    }

    function handleSuccess(status) {
        setSelected(null);
        setSuccess(status === "completed" ? "Withdrawal completed successfully." : "Withdrawal rejected successfully.");
        refresh();
    }

    const stats = result?.statistics ?? {};
    const pagination = result?.data;
    const records = pagination?.data ?? [];
    const sandbox = result?.sandbox === true;
    const blocked = loading || Boolean(error || dateError);

    return (
        <div className="management-page" lang={language} dir={language==="ar"?"rtl":"ltr"}>
            <header className="dashboard-header">
                <div className="dashboard-header-content">
                    <span className="dashboard-welcome">{t("YLLA-TASHA ADMIN PORTAL")}</span>

                    <h1>{t("Withdrawals Management")}</h1>

                    <p>{t("Review owner withdrawal requests and manage wallet disbursements.")}</p>
                </div>
                
            </header>

            <div className="dashboard-statistics mb-4">
                {[
                    ["Total Withdrawals", stats.total, Wallet, "green"],
                    ["Pending Requests", stats.pending, Clock, "gold"],
                    ["Completed", stats.completed, CircleCheck, "green"],
                    ["Rejected", stats.rejected, CircleX, "gold"]
                ].map(([label, value, Icon, color]) => (
                    <DashboardStatCard
                        key={label}
                        label={t(label)}
                        value={value ?? 0}
                        icon={Icon}
                        color={color}
                        description={result ? t("All withdrawal records") : t("Loading statistics")}
                    />
                ))}
            </div>

            <div className="row g-3 mb-4">
                {[
                    ["Pending Withdrawal Amount", stats.pending_amount],
                    ["Completed Withdrawal Amount", stats.completed_amount]
                ].map(([label, amount]) => (
                    <div className="col-md-6" key={label}>
                        <section className="dashboard-card h-100">
                            <p className="text-muted mb-2">{t(label)}</p>
                            <h3 className="mb-0">
                                {formatMoney(amount)}
                            </h3>
                        </section>
                    </div>
                ))}
            </div>

            {result && (
                <div className={`alert ${sandbox ? "alert-warning" : "alert-danger"}`}>
                    {sandbox
                        ? t("Sandbox mode: withdrawal decisions affect the internal ledger only.")
                        : t("Withdrawal processing is disabled outside the sandbox.")}
                </div>
            )}

            {success && (
                <div className="alert alert-success" role="status">
                    {t(success)}
                </div>
            )}

            <section className="dashboard-card mb-4">
                <div className="row g-3">
                    <div className="col-lg-4">
                        <label
                            htmlFor="withdrawal-search"
                            className="form-label"
                        >{t("Search")}</label>

                        <input
                            id="withdrawal-search"
                            className="form-control"
                            placeholder={t("ID, business or owner")}
                            maxLength={200}
                            value={filters.search}
                            onChange={event =>
                                changeFilter("search", event.target.value)}
                        />
                    </div>

                    {[
                        ["status", "Status", withdrawalStatuses],
                        ["method", "Method", withdrawalMethods]
                    ].map(([key, label, options]) => (
                        <div className="col-lg-4" key={key}>
                            <label
                                className="form-label"
                                htmlFor={`withdrawal-${key}`}
                            >
                                {t(label)}
                            </label>

                            <select
                                id={`withdrawal-${key}`}
                                className="form-select"
                                value={filters[key]}
                                onChange={event =>
                                    changeFilter(key, event.target.value)}
                            >
                                <option value="">{t(label === "Status" ? "All Statuses" : "All Methods")}</option>

                                {options.map(option => (
                                    <option key={option} value={option}>
                                        {t(rawLabel(option))}
                                    </option>
                                ))}
                            </select>
                        </div>
                    ))}

                    {[
                        ["date_from", "Date From"],
                        ["date_to", "Date To"]
                    ].map(([key, label]) => (
                        <div className="col-md-4" key={key}>
                            <label
                                className="form-label"
                                htmlFor={`withdrawal-${key}`}
                            >
                                {t(label)}
                            </label>

                            <input
                                id={`withdrawal-${key}`}
                                type="date"
                                className="form-control"
                                value={filters[key]}
                                onChange={event =>
                                    changeFilter(key, event.target.value)}
                            />
                        </div>
                    ))}

                    <div className="col-md-4 d-flex align-items-end gap-2">
                        <button
                            className="management-btn-secondary"
                            onClick={reset}
                        >
                            <RotateCcw size={16} />{t("Reset")}</button>

                        <button
                            className="management-btn-secondary"
                            disabled={Boolean(dateError)}
                            onClick={refresh}
                        >{t("Refresh")}</button>
                    </div>
                </div>

                {dateError && (
                    <div className="text-danger mt-3" role="alert">
                        {t(dateError)}
                    </div>
                )}
            </section>

            <section className="dashboard-card">
                <div className="mb-3">
                    <label className="form-label" htmlFor="adminwithdrawals-page-size">{t("Records per page")}</label>
                    <select className="form-select" id="adminwithdrawals-page-size" value={perPage} onChange={e=>{setPerPage(catalogPageSize(e.target.value));setPage(1);refresh();}}>
                        {catalogPageSizes.map(size=><option key={size} value={size}>{size}</option>)}
                    </select>
                    <p className="text-muted small mt-2">{t("Date filters use Jordan time (Asia/Amman).")} {t("Recorded values are not proof of real bank transfers.")}</p>
                </div>
                
                <h5 className="mb-3">{t("Withdrawal Requests")}</h5>

                {error && (
                    <div className="alert alert-danger" role="alert">
                        {t(error)}
                    </div>
                )}

                <div className="table-responsive">
                    <CompactDashboardTable primaryColumns={[1, 2, 3, 5]} className="table management-table align-middle">
                        <thead>
                            <tr>
                                <th>{t("ID")}</th>
                                <th>{t("Business")}</th>
                                <th>{t("Owner")}</th>
                                <th>{t("Amount")}</th>
                                <th>{t("Method")}</th>
                                <th>{t("Status")}</th>
                                <th>{t("Requested At")}</th>
                                <th>{t("Actions")}</th>
                            </tr>
                        </thead>

                        <tbody>
                            {blocked || !records.length ? (
                                <tr>
                                    <td colSpan={8} className="text-center py-5">
                                        {dateError
                                            ? t("Correct the date filters.")
                                            : loading
                                                ? t("Loading withdrawals...")
                                                : error
                                                    ? t("Unable to load records.")
                                                    : t("No withdrawal requests found.")}
                                    </td>
                                </tr>
                            ) : records.map(record => (
                                <tr key={record.id}>
                                    <td>#{record.id}</td>
                                    <td>{(language==="ar" ? record.business?.name_ar || record.business?.name_en : record.business?.name_en) ?? "—"}</td>
                                    <td>{personName(record.business?.owner)}</td>
                                    <td>
                                        {formatMoney(record.amount, record.currency)}
                                    </td>
                                    <td>{t(rawLabel(record.method))}</td>

                                    <td>
                                        <span className={`badge text-bg-${withdrawalBadge(record.status)}`}>
                                            {t(rawLabel(record.status))}
                                        </span>

                                        {withdrawalLedgerStatus(record) === "review_required" && (
                                            <small className="d-block text-danger mt-1">{t("Review required")}</small>
                                        )}
                                    </td>

                                    <td>{formatDate(record.created_at)}</td>

                                    <td>
                                        <div className="d-flex flex-wrap gap-2">
                                            <button
                                                className="management-btn-secondary"
                                                aria-label={`${t("View withdrawal")} ${record.id}`}
                                                onClick={() =>
                                                    setSelected({ record, action: "view" })}
                                            >
                                                <Eye size={16} />
                                            </button>

                                            {record.status === "pending" && (
                                                <>
                                                    <button
                                                        className="btn btn-sm btn-outline-success"
                                                        disabled={!canDecideWithdrawal(
                                                            record, sandbox, "complete"
                                                        )}
                                                        onClick={() =>
                                                            setSelected({ record, action: "complete" })}
                                                    >{t("Complete")}</button>

                                                    <button
                                                        className="btn btn-sm btn-outline-danger"
                                                        disabled={!canDecideWithdrawal(
                                                            record, sandbox, "reject"
                                                        )}
                                                        onClick={() =>
                                                            setSelected({ record, action: "reject" })}
                                                    >{t("Reject")}</button>
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </CompactDashboardTable>
                </div>

                {!blocked && (
                    <ManagementPagination language={language}
                        pagination={pagination}
                        loading={loading}
                        entity="withdrawals"
                        onChange={nextPage => {
                            setPage(nextPage);
                            setLoading(true);
                            setError("");
                        }}
                    />
                )}
            </section>

            {selected && (
                <AdminWithdrawalModal language={language}
                    record={selected.record}
                    action={selected.action}
                    sandbox={sandbox}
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
