import CompactDashboardTable from "../../components/management/CompactDashboardTable";
import useAdminCatalogLanguage from "../../hooks/useAdminCatalogLanguage";
import { catalogPageSize, catalogPageSizes } from "../../utils/adminCatalogRules.mjs";
import { financeText, financePaymentParams, recordScopeLabel } from "../../utils/adminFinancePresentation.mjs";
import { useEffect, useState } from "react";

import {
    CreditCard,
    CircleCheck,
    CircleX,
    Clock,
    RotateCcw,
    Search,
    Eye,
    Undo2,
    Ban
} from "lucide-react";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";
import ManagementPagination from "../../components/management/ManagementPagination";

import { getAdminPayments } from "../../services/adminPaymentService";
import { getApiError } from "../../utils/management";

import {
    paymentStatuses,
    paymentTargets,
    paymentMethods,
    paymentProviders,
    emptyPaymentFilters,
    formatLabel as rawLabel,
    formatMoney,
    formatDate,
    paymentTarget,
    payerName,
    badgeColor,
    validateDateRange,
    makePaymentParams
} from "../../utils/adminPaymentRules";

function PaymentBadge({ status, language }) {
    const formatLabel=value=>financeText(language,rawLabel(value));
    return (
        <span className={`management-badge ${badgeColor(status)}`}>
            {formatLabel(status)}
        </span>
    );
}

function PaymentDetails({ payment, onClose, language }) {
    const t=text=>financeText(language,text);
    const formatLabel=value=>t(rawLabel(value));
    const target = paymentTarget(payment);

    const fields = [
        ["Payment ID", `#${payment.id}`],
        ["Payer", payerName(payment)],
        ["Email", payment.user?.email ?? "—"],
        ["Payment Type", formatLabel(target.type)],
        ["Reference", target.label],
        ["Record Scope", t(recordScopeLabel(payment.record_scope))],
        ["Amount", formatMoney(payment.amount, payment.currency)],
        ["Payment Method", formatLabel(payment.payment_method)],
        ["Provider", formatLabel(payment.provider)],
        ["Status", <PaymentBadge language={language} status={payment.status} />],
        ["Created At", formatDate(payment.created_at)],
        ["Paid At", formatDate(payment.paid_at)],
        ["Updated At", formatDate(payment.updated_at)]
    ];

    return (
        <ManagementModal
            language={language}
            title={`${t("Payment")} #${payment.id}`}
            large
            onClose={onClose}
        >
            <div className="modal-body">
                <h6 className="mb-3">{t("Payment Information")}</h6>

                <dl className="row">
                    {fields.map(([label, value]) => (
                        <div className="col-md-6 mb-3" key={t(label)}>
                            <dt className="text-muted small">{t(label)}</dt>
                            <dd className="fw-semibold mt-1">{value}</dd>
                        </div>
                    ))}
                </dl>

                <hr />

                <h6>{t("Refund History")}</h6>

                {!payment.refunds?.length ? (
                    <p className="text-muted">{t("No refund records.")}</p>
                ) : (
                    <div className="table-responsive">
                        <table className="table align-middle">
                            <thead>
                                <tr>
                                    <th>{t("Refund ID")}</th>
                                    <th>{t("Amount")}</th>
                                    <th>{t("Status")}</th>
                                    <th>{t("Refunded At")}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {payment.refunds.map(refund => (
                                    <tr key={refund.id}>
                                        <td>#{refund.id}</td>
                                        <td>
                                            {formatMoney(
                                                refund.amount,
                                                payment.currency
                                            )}
                                        </td>
                                        <td>{formatLabel(refund.status)}</td>
                                        <td>{formatDate(refund.refunded_at)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <div className="alert alert-light border mb-0">
                    {t("Financial records are read-only. Refunds are managed through a separate workflow.")}
                </div>
            </div>

            <div className="modal-footer">
                <button
                    type="button"
                    className="management-btn-secondary"
                    onClick={onClose}
                >
                    {t("Close")}
                </button>
            </div>
        </ManagementModal>
    );
}

function FilterSelect({ label, name, value, options, onChange, language }) {
    const t=text=>financeText(language,text);
    const formatLabel=value=>t(name==="date_basis" ? (value==="created"?"Created Date":"Paid Date"):rawLabel(value));
    return (
        <div className="col-sm-6 col-lg-3">
            <label className="form-label" htmlFor={`payment-${name}`}>
                {t(label)}
            </label>

            <select
                id={`payment-${name}`}
                className="form-select"
                value={value}
                onChange={event => onChange(name, event.target.value)}
            >
                {name!=="date_basis"&&<option value="">{t("All")}</option>}

                {options.map(option => (
                    <option key={option} value={option}>
                        {formatLabel(option)}
                    </option>
                ))}
            </select>
        </div>
    );
}

export default function AdminPayments() {
    const { language }=useAdminCatalogLanguage();
    const t=text=>financeText(language,text);
    const formatLabel=value=>t(rawLabel(value));
    const [perPage,setPerPage]=useState(10);
    const [filters, setFilters] = useState({ ...emptyPaymentFilters, date_basis:"created" });
    const [page, setPage] = useState(1);
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selected, setSelected] = useState(null);
    const [version, setVersion] = useState(0);
    const [delay, setDelay] = useState(0);

    const dateError = validateDateRange(
        filters.date_from,
        filters.date_to
    );

    useEffect(() => {
        if (dateError) return;

        const controller = new AbortController();

        const timer = setTimeout(async () => {
            try {
                const data = await getAdminPayments(
                    financePaymentParams(makePaymentParams(filters, page),filters,perPage),
                    controller.signal
                );

                if (!controller.signal.aborted) {
                    const lastPage = data.data?.last_page ?? 1;

                    if (page > lastPage) {
                        setPage(lastPage);
                        return;
                    }

                    setResult(data);
                    setLoading(false);
                }
            } catch (requestError) {
                if (!controller.signal.aborted) {
                    setError(
                        getApiError(
                            requestError,
                            "Unable to load payments."
                        )
                    );

                    setLoading(false);
                }
            }
        }, delay);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [filters, page, version, delay, dateError, perPage]);

    function changeFilter(name, value) {
        const next = { ...filters, [name]: value };

        setFilters(next);
        setPage(1);
        setError("");
        setDelay(name === "search" ? 350 : 0);
        setLoading(!validateDateRange(next.date_from, next.date_to));
    }

    function reset() {
        setFilters({ ...emptyPaymentFilters, date_basis:"created" });
        setPage(1);
        setDelay(0);
        setLoading(true);
        setError("");
        setVersion(previous => previous + 1);
    }

    function refresh() {
        setLoading(true);
        setError("");
        setDelay(0);
        setVersion(previous => previous + 1);
    }

    function changePage(nextPage) {
        setLoading(true);
        setError("");
        setDelay(0);
        setPage(nextPage);
    }

    const stats = result?.statistics ?? {};
    const pagination = result?.data;
    const payments = pagination?.data ?? [];
    const blocked = loading || Boolean(error) || Boolean(dateError);

    const cards = [
        ["Total Payments", "total", CreditCard, "green", "All transactions"],
        ["Paid", "paid", CircleCheck, "green", "Fully paid transactions"],
        ["Pending", "pending", Clock, "gold", "Awaiting payment"],
        ["Failed", "failed", CircleX, "gold", "Failed transactions"],
        ["Refunded", "refunded", Undo2, "green", "Fully refunded"],
        ["Partially Refunded", "partially_refunded", Undo2, "gold", "Partial refunds"],
        ["Cancelled", "cancelled", Ban, "gold", "Cancelled transactions"]
    ];

    return (
        <div className="management-page" lang={language} dir={language==="ar"?"rtl":"ltr"}>
            <header className="dashboard-header">
                <div className="dashboard-header-content">
                    <span className="dashboard-welcome">
                        {t("YLLA-TASHA ADMIN PORTAL")}
                    </span>

                    <h1>{t("Payments Management")}</h1>

                    <p>
                        {t("Monitor booking, subscription and advertisement payments.")}
                    </p>
                </div>
                
            </header>

            <p className="text-muted small">{t("Platform totals (not affected by filters)")}</p>
            <p className="text-muted small">{t("All figures are recorded values, not verified bank balances.")}</p>
            <div className="dashboard-statistics mb-4">
                {cards.map(([label, key, Icon, color, description]) => (
                    <DashboardStatCard
                        key={key}
                        label={t(label)}
                        value={stats[key] ?? 0}
                        icon={Icon}
                        color={color}
                        description={t(description)}
                    />
                ))}
            </div>

            <section className="dashboard-card mb-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5 className="mb-0">{t("Payment Filters")}</h5>

                    <button
                        type="button"
                        className="management-btn-secondary"
                        onClick={reset}
                    >
                        <RotateCcw size={16} /> {t("Reset")}
                    </button>
                </div>

                <div className="row g-3">
                    <div className="col-12">
                        <label className="form-label" htmlFor="payment-search">
                            {t("Search Payments")}
                        </label>

                        <div className="input-group">
                            <span className="input-group-text">
                                <Search size={18} />
                            </span>

                            <input
                                id="payment-search"
                                className="form-control"
                                maxLength={200}
                                placeholder={t("Payment ID, booking number, name or email")}
                                value={filters.search}
                                onChange={event =>
                                    changeFilter("search", event.target.value)
                                }
                            />
                        </div>
                    </div>

                    {[
                        ["Status", "status", paymentStatuses],
                        ["Payment Type", "target_type", paymentTargets],
                        ["Method", "payment_method", paymentMethods],
                        ["Provider", "provider", paymentProviders],
                        ["Record Scope", "record_scope", ["sandbox","unverified"]],
                        ["Date Basis", "date_basis", ["created","paid"]]
                    ].map(([label, name, options]) => (
                        <FilterSelect
                            language={language}
                            key={name}
                            label={t(label)}
                            name={name}
                            options={options}
                            value={filters[name]??""}
                            onChange={changeFilter}
                        />
                    ))}

                    {[
                        ["Created From", "date_from"],
                        ["Created To", "date_to"]
                    ].map(([label, name]) => (
                        <div className="col-md-6" key={name}>
                            <label className="form-label" htmlFor={name}>
                                {t(label)}
                            </label>

                            <input
                                id={name}
                                type="date"
                                className="form-control"
                                value={filters[name]??""}
                                onChange={event =>
                                    changeFilter(name, event.target.value)
                                }
                            />
                        </div>
                    ))}
                </div>

                <div className="mt-3"><label className="form-label" htmlFor="payment-page-size">{t("Records per page")}</label><select className="form-select" id="payment-page-size" value={perPage} onChange={e=>{setPerPage(catalogPageSize(e.target.value));setPage(1);refresh();}}>{catalogPageSizes.map(size=><option key={size} value={size}>{size}</option>)}</select></div>
                {dateError && (
                    <div className="alert alert-warning mt-3 mb-0" role="alert">
                        {t(dateError)}
                    </div>
                )}
            </section>

            <section className="dashboard-card">
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5 className="mb-0">{t("Payment Records")}</h5>

                    <button
                        type="button"
                        className="management-btn-secondary"
                        onClick={refresh}
                        disabled={loading || Boolean(dateError)}
                    >
                        <RotateCcw size={16} /> {t("Refresh")}
                    </button>
                </div>

                {error && (
                    <div className="alert alert-danger" role="alert">
                        {t(error)}
                    </div>
                )}

                <div className="table-responsive">
                    <CompactDashboardTable primaryColumns={[1, 2, 4, 7, 9]} className="table management-table align-middle">
                        <thead>
                            <tr>
                                <th>{t("Payment ID")}</th>
                                <th>{t("Payer")}</th>
                                <th>{t("Type")}</th>
                                <th>{t("Reference")}</th>
                                <th>{t("Amount")}</th>
                                <th>{t("Method")}</th>
                                <th>{t("Provider")}</th>
                                <th>{t("Status")}</th>
                                <th>{t("Record Scope")}</th>
                                <th>{t("Created At")}</th>
                                <th>{t("Paid At")}</th>
                                <th>{t("Actions")}</th>
                            </tr>
                        </thead>

                        <tbody>
                            {blocked || !payments.length ? (
                                <tr>
                                    <td colSpan={12} className="text-center py-5">
                                        {t(dateError) || (
                                            loading
                                                ? t("Loading payments...")
                                                : error
                                                    ? t("Unable to load payments.")
                                                    : t("No payments found.")
                                        )}
                                    </td>
                                </tr>
                            ) : payments.map(payment => {
                                const target = paymentTarget(payment);

                                return (
                                    <tr key={payment.id}>
                                        <td className="fw-semibold">#{payment.id}</td>
                                        <td>{payerName(payment)}</td>
                                        <td>{formatLabel(target.type)}</td>
                                        <td>{target.label}</td>
                                        <td>{formatMoney(payment.amount, payment.currency)}</td>
                                        <td>{formatLabel(payment.payment_method)}</td>
                                        <td>{formatLabel(payment.provider)}</td>
                                        <td><PaymentBadge language={language} status={payment.status} /></td>
                                        <td>{t(recordScopeLabel(payment.record_scope))}</td>
                                        <td>{formatDate(payment.created_at)}</td>
                                        <td>{formatDate(payment.paid_at)}</td>
                                        <td>
                                            <button
                                                type="button"
                                                className="management-btn-secondary"
                                                aria-label={`${t("View payment")} ${payment.id}`}
                                                onClick={() => setSelected(payment)}
                                            >
                                                <Eye size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </CompactDashboardTable>
                </div>

                {!blocked && (
                    <ManagementPagination
                        language={language}
                        pagination={pagination}
                        loading={loading}
                        onChange={changePage}
                        entity="payments"
                    />
                )}
            </section>

            {selected && (
                <PaymentDetails
                    language={language}
                    payment={selected}
                    onClose={() => setSelected(null)}
                />
            )}
        </div>
    );
}
