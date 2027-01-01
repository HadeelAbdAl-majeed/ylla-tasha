import CompactDashboardTable from "./CompactDashboardTable";
import { useEffect, useState } from "react";
import { useOwnerLanguage } from "../../hooks/useOwnerLanguage";
import { financeText, financeName } from "../../utils/ownerFinancePresentation";

import {
    Eye,
    Plus,
    RotateCcw,
} from "lucide-react";

import FinanceBalanceCards from "./FinanceBalanceCards";
import FinanceDetailsModal from "./FinanceDetailsModal";
import WithdrawalFormModal from "./WithdrawalFormModal";

import {
    getFinanceBusinesses,
    getWalletHistory,
    getWithdrawals,
} from "../../services/ownerFinanceService";

import {
    withdrawalStatuses,
    withdrawalMethods,
    transactionStatuses,
    formatMoney as money,
    formatDate as date,
    formatLabel as label,
    ledgerScope,
    ledgerScopes,
    badgeColor,
    canWithdraw,
    filterFinanceRecords,
    paginateFinance,
} from "../../utils/ownerFinanceRules";

import { getApiError } from "../../utils/management";

const emptyFilters = {
    search: "",
    status: "",
    direction: "",
    method: "",
    type: "",
    cashScope: "",
};

export default function OwnerFinancePage({
    withdrawalMode = false,
}) {
    const { ar } = useOwnerLanguage();
    const t = value => financeText(ar, value);
    const formatMoney = (value, currency) => money(value, currency, ar);
    const formatDate = value => date(value, ar);
    const formatLabel = value => t(label(value));
    const [businesses, setBusinesses] = useState([]);
    const [businessId, setBusinessId] = useState("");
    const [wallet, setWallet] = useState(null);

    const [loadingBusinesses, setLoadingBusinesses] = useState(true);
    const [loadingWallet, setLoadingWallet] = useState(false);

    const [businessError, setBusinessError] = useState("");
    const [walletError, setWalletError] = useState("");

    const [version, setVersion] = useState(0);
    const [filters, setFilters] = useState(emptyFilters);
    const [page, setPage] = useState(1);
    const [modal, setModal] = useState(null);
    const [notice, setNotice] = useState("");
    const [uncertainNotice, setUncertainNotice] = useState(false);

    useEffect(() => {
        const controller = new AbortController();

        getFinanceBusinesses(controller.signal)
            .then(records => {
                if (controller.signal.aborted) return;

                setBusinesses(records);
                setBusinessError("");
                setLoadingBusinesses(false);
            })
            .catch(error => {
                if (controller.signal.aborted) return;

                setBusinessError(getApiError(error));
                setLoadingBusinesses(false);
            });

        return () => controller.abort();
    }, [version]);

    useEffect(() => {
        if (!businessId) return;

        const controller = new AbortController();

        const request = withdrawalMode
            ? getWithdrawals
            : getWalletHistory;

        request(businessId, controller.signal)
            .then(data => {
                if (controller.signal.aborted) return;

                setWallet(data);
                setWalletError("");
                setLoadingWallet(false);
            })
            .catch(error => {
                if (controller.signal.aborted) return;

                setWallet(null);
                setWalletError(getApiError(error));
                setLoadingWallet(false);
            });

        return () => controller.abort();
    }, [businessId, version, withdrawalMode]);

    const business = businesses.find(
        item => String(item.id) === businessId
    );

    const loading = loadingBusinesses || loadingWallet;
    const error = businessError || walletError;
    const records = wallet?.records ?? [];

    const transactionTypes = Array.from(
        new Set(
            records
                .map(record => record.transaction_type)
                .filter(Boolean)
        )
    ).sort();

    const pagination = paginateFinance(
        filterFinanceRecords(records, filters),
        page
    );

    const eligible = !loading
        && !error
        && canWithdraw(business, wallet);

    function changeBusiness(value) {
        setBusinessId(value);
        setWallet(null);
        setWalletError("");
        setLoadingWallet(Boolean(value));
        setFilters(emptyFilters);
        setPage(1);
        setNotice("");
        setUncertainNotice(false);
        setModal(null);
    }

    function changeFilter(name, value) {
        setFilters(previous => ({
            ...previous,
            [name]: value,
        }));

        setPage(1);
    }

    function refresh() {
        setLoadingBusinesses(true);
        setLoadingWallet(Boolean(businessId));
        setBusinessError("");
        setWalletError("");
        setWallet(null);
        setVersion(previous => previous + 1);
    }

    function saved() {
        setModal(null);
        setNotice(t("Withdrawal request submitted successfully."));
        setUncertainNotice(false);
        setPage(1);
        setFilters(emptyFilters);
        refresh();
    }

    function closeWithdrawal(uncertain) {
        if (uncertain) {
            setUncertainNotice(true);
            setNotice("");
        }
        setModal(null);
        refresh();
    }

    const columns = withdrawalMode
        ? [
            "ID",
            "Amount",
            "Method",
            "Requested At",
            "Processed At",
            "Status",
            "Actions",
        ]
        : [
            "ID",
            "Transaction Type",
            "Direction",
            "Cash scope",
            "Amount",
            "Date",
            "Status",
            "Actions",
        ];

    return (
        <div className="management-page" dir={ar ? "rtl" : "ltr"}>

            <header className="management-header">
                <div>
                    <h1>
                        {withdrawalMode
                            ? t("Withdrawals Management")
                            : t("Wallet Management")}
                    </h1>

                    <p>
                        {withdrawalMode
                            ? t("Request withdrawals and track their status.")
                            : t("Monitor your balances and financial transactions.")}
                    </p>
                </div>

                {withdrawalMode ? (
                    <button
                        type="button"
                        className="management-primary-btn"
                        disabled={!eligible}
                        onClick={() => setModal({ mode: "create" })}
                    >
                        <Plus size={18} />
                            {t("Request Withdrawal")}
                        </button>
                ) : (
                    <button
                        type="button"
                        className="management-primary-btn"
                        disabled={loading}
                        onClick={refresh}
                    >
                        <RotateCcw size={18} />
                            {t("Refresh")}
                        </button>
                )}
            </header>

            <FinanceBalanceCards
                ar={ar} t={t}
                wallet={wallet}
                loading={loading}
                error={error}
                withdrawalMode={withdrawalMode}
            />

            {error && (
                <div className="alert alert-danger" role="alert">
                    {error}

                    <button
                        type="button"
                        className="btn btn-sm btn-outline-danger ms-3"
                        onClick={refresh}
                    >
                            {t("Retry")}
                        </button>
                </div>
            )}

            {uncertainNotice && <div className="alert alert-warning" role="alert">{t("Do not submit again until you have verified whether the previous request was recorded.")}</div>}
            {notice && (
                <div className="alert alert-success" role="status">
                    {notice}
                </div>
            )}

            <section className="management-card p-3 mb-4">
                <label
                    htmlFor="finance-business"
                    className="form-label fw-bold"
                >
                            {t("Select Business")}
                        </label>

                <div className="d-flex gap-2 flex-wrap">
                    <select
                        id="finance-business"
                        className="form-select flex-grow-1"
                        value={businessId}
                        disabled={loadingBusinesses}
                        onChange={event =>
                            changeBusiness(event.target.value)
                        }
                    >
                        <option value="">
                            {t("Choose a business")}
                        </option>

                        {businesses.map(item => (
                            <option key={item.id} value={item.id}>
                                {financeName(item, ar)}
                            </option>
                        ))}
                    </select>

                    <button
                        type="button"
                        className="management-secondary-btn"
                        disabled={loading}
                        onClick={refresh}
                    >
                        <RotateCcw size={16} />
                            {t("Refresh")}
                        </button>
                </div>

                {!loadingBusinesses
                    && !businessError
                    && !businesses.length && (
                    <p className="text-muted mt-3 mb-0">
                            {t("No commercial businesses available.")}
                        </p>
                )}

                {withdrawalMode
                    && business
                    && wallet
                    && !eligible
                    && !loading
                    && !error && (
                    <div className="alert alert-warning mt-3 mb-0">
                            {t("Withdrawals require an active, verified business with a positive available balance.")}
                        </div>
                )}
            </section>

            {!businessId && !loading && !error && <p className="text-muted">{t("No data yet. Choose a business to see its balances.")}</p>}
            <div className="alert alert-info">
                {withdrawalMode
                    ? t("Withdrawal requests use sandbox processing only.")
                    : t("Advertising credits and pending ledger entries are excluded from the cash balance.")}
                <div className="small mt-1">{t(withdrawalMode ? "Request recorded → Admin review → Simulated completion or rejection" : "Server balances are authoritative. Only available JOD cash ledger entries count; reservations are separate.")}</div>
            </div>

            <section className="management-card">
                <div className="p-3">
                    <h5 className="fw-bold mb-0">
                        {withdrawalMode
                            ? t("Withdrawal History")
                            : t("Transaction History")}
                    </h5>
                </div>

                <div className="management-filters">

                    <input
                        type="search"
                        className="form-control"
                        aria-label={t("Search financial records")}
                        placeholder={t("Search records...")}
                        value={filters.search}
                        onChange={event =>
                            changeFilter("search", event.target.value)
                        }
                    />

                    <select
                        className="form-select"
                        aria-label={t("Filter status")}
                        value={filters.status}
                        onChange={event =>
                            changeFilter("status", event.target.value)
                        }
                    >
                        <option value="">
                            {t("All Statuses")}
                        </option>

                        {(withdrawalMode
                            ? withdrawalStatuses
                            : transactionStatuses
                        ).map(status => (
                            <option key={status} value={status}>
                                {formatLabel(status)}
                            </option>
                        ))}
                    </select>

                    {withdrawalMode ? (
                        <select
                            className="form-select"
                            aria-label={t("Filter withdrawal method")}
                            value={filters.method}
                            onChange={event =>
                                changeFilter("method", event.target.value)
                            }
                        >
                            <option value="">
                            {t("All Methods")}
                        </option>

                            {withdrawalMethods.map(method => (
                                <option key={method} value={method}>
                                    {formatLabel(method)}
                                </option>
                            ))}
                        </select>
                    ) : (
                        <>
                            <select
                                className="form-select"
                                aria-label={t("Filter direction")}
                                value={filters.direction}
                                onChange={event =>
                                    changeFilter(
                                        "direction",
                                        event.target.value
                                    )
                                }
                            >
                                <option value="">
                            {t("All Directions")}
                        </option>
                                <option value="credit">
                            {t("Credit")}
                        </option>
                                <option value="debit">
                            {t("Debit")}
                        </option>
                            </select>

                            <select
                                className="form-select"
                                aria-label={t("Filter transaction type")}
                                value={filters.type}
                                onChange={event =>
                                    changeFilter("type", event.target.value)
                                }
                            >
                                <option value="">
                            {t("All Types")}
                        </option>

                                {transactionTypes.map(type => (
                                    <option key={type} value={type}>
                                        {formatLabel(type)}
                                    </option>
                                ))}
                            </select>
                            <select className="form-select" aria-label={t("Filter cash scope")} value={filters.cashScope} onChange={event => changeFilter("cashScope", event.target.value)}>
                                <option value="">{t("All cash scopes")}</option>
                                {ledgerScopes.map(scope => <option key={scope} value={scope}>{t(scope)}</option>)}
                            </select>
                        </>
                    )}

                    <button
                        type="button"
                        className="management-secondary-btn"
                        onClick={() => {
                            setFilters(emptyFilters);
                            setPage(1);
                        }}
                    >
                            {t("Reset")}
                        </button>
                </div>

                <div className="table-responsive">
                    <CompactDashboardTable className="table management-table">
                        <thead>
                            <tr>
                                {columns.map(column => (
                                    <th key={column} scope="col">
                                        {t(column)}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {loading || error || !pagination.data.length ? (
                                <tr>
                                    <td
                                        colSpan={columns.length}
                                        className="text-center text-muted py-4"
                                    >
                                        {loading
                                            ? t("Loading financial records...")
                                            : error
                                                ? t("Unable to load records.")
                                                : !businessId
                                                    ? t("Select a business.")
                                                    : t("No records found.")}
                                    </td>
                                </tr>
                            ) : pagination.data.map(record => (
                                <tr key={record.id}>
                                    <td>{record.id}</td>

                                    {withdrawalMode ? (
                                        <>
                                            <td>
                                                {formatMoney(
                                                    record.amount,
                                                    record.currency
                                                )}
                                            </td>

                                            <td>
                                                {formatLabel(record.method)}
                                            </td>

                                            <td>
                                                {formatDate(record.created_at)}
                                            </td>

                                            <td>
                                                {formatDate(record.processed_at)}
                                            </td>
                                        </>
                                    ) : (
                                        <>
                                            <td>
                                                {formatLabel(
                                                    record.transaction_type
                                                )}
                                            </td>

                                            <td>
                                                {formatLabel(record.direction)}
                                            </td>
                                            <td><span className="small">{t(ledgerScope(record))}</span></td>

                                            <td className={
                                                record.direction === "credit"
                                                    ? "text-success fw-bold"
                                                    : record.direction === "debit"
                                                        ? "text-danger fw-bold"
                                                        : ""
                                            }>
                                                {record.direction === "credit"
                                                    ? "+"
                                                    : record.direction === "debit"
                                                        ? "-"
                                                        : ""}

                                                {formatMoney(
                                                    record.amount,
                                                    record.currency
                                                )}
                                            </td>

                                            <td>
                                                {formatDate(record.created_at)}
                                            </td>
                                        </>
                                    )}

                                    <td>
                                        <span className={
                                            `badge text-bg-${badgeColor(record.status)}`
                                        }>
                                            {formatLabel(record.status)}
                                        </span>
                                    </td>

                                    <td>
                                        <button
                                            type="button"
                                            className="management-action-btn"
                                            title={t("View details")}
                                            aria-label={
                                                `${t("View record")} ${record.id}`
                                            }
                                            onClick={() => setModal({
                                                mode: "details",
                                                record,
                                            })}
                                        >
                                            <Eye size={16} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </CompactDashboardTable>
                </div>

                {businessId && !loading && !error && (
                    <div className="management-pagination">
                        <span>{t("Page")} {pagination.current_page} {t("of")} {pagination.last_page} · {pagination.total}</span>
                        <div className="pagination-buttons">
                            <button type="button" className="management-btn-secondary" disabled={pagination.current_page <= 1} onClick={() => setPage(pagination.current_page - 1)}>{t("Previous")}</button>
                            <button type="button" className="management-btn-secondary" disabled={pagination.current_page >= pagination.last_page} onClick={() => setPage(pagination.current_page + 1)}>{t("Next")}</button>
                        </div>
                    </div>
                )}
            </section>

            {modal?.mode === "details" && (
                <FinanceDetailsModal
                    ar={ar} t={t}
                    record={modal.record}
                    withdrawalMode={withdrawalMode}
                    onClose={() => setModal(null)}
                />
            )}

            {modal?.mode === "create"
                && withdrawalMode
                && business
                && wallet && (
                <WithdrawalFormModal
                    ar={ar} t={t}
                    business={business}
                    wallet={wallet}
                    onClose={closeWithdrawal}
                    onSaved={saved}
                />
            )}
        </div>
    );
}
