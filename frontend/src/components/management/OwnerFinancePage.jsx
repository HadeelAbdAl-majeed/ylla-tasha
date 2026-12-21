import { useEffect, useState } from "react";

import {
    Eye,
    Plus,
    RotateCcw,
} from "lucide-react";

import FinanceBalanceCards from "./FinanceBalanceCards";
import FinanceDetailsModal from "./FinanceDetailsModal";
import WithdrawalFormModal from "./WithdrawalFormModal";
import ManagementPagination from "./ManagementPagination";

import {
    getFinanceBusinesses,
    getWalletHistory,
    getWithdrawals,
} from "../../services/ownerFinanceService";

import {
    withdrawalStatuses,
    withdrawalMethods,
    transactionStatuses,
    formatMoney,
    formatDate,
    formatLabel,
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
};

export default function OwnerFinancePage({
    withdrawalMode = false,
}) {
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
        setNotice("Withdrawal request submitted successfully.");
        setPage(1);
        setFilters(emptyFilters);
        refresh();
    }

    function closeWithdrawal() {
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
            "Amount",
            "Date",
            "Status",
            "Actions",
        ];

    return (
        <div className="management-page">

            <header className="management-header">
                <div>
                    <h1>
                        {withdrawalMode
                            ? "Withdrawals Management"
                            : "Wallet Management"}
                    </h1>

                    <p>
                        {withdrawalMode
                            ? "Request withdrawals and track their status."
                            : "Monitor your balances and financial transactions."}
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
                        Request Withdrawal
                    </button>
                ) : (
                    <button
                        type="button"
                        className="management-primary-btn"
                        disabled={loading}
                        onClick={refresh}
                    >
                        <RotateCcw size={18} />
                        Refresh
                    </button>
                )}
            </header>

            <FinanceBalanceCards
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
                        Retry
                    </button>
                </div>
            )}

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
                    Select Business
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
                        <option value="">Choose a business</option>

                        {businesses.map(item => (
                            <option key={item.id} value={item.id}>
                                {item.name_en}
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
                        Refresh
                    </button>
                </div>

                {!loadingBusinesses
                    && !businessError
                    && !businesses.length && (
                    <p className="text-muted mt-3 mb-0">
                        No commercial businesses available.
                    </p>
                )}

                {withdrawalMode
                    && business
                    && wallet
                    && !eligible
                    && !loading
                    && !error && (
                    <div className="alert alert-warning mt-3 mb-0">
                        Withdrawals require an active, verified business
                        with a positive available balance.
                    </div>
                )}
            </section>

            <div className="alert alert-info">
                {withdrawalMode
                    ? "Withdrawal requests use sandbox processing only."
                    : "Advertising credits and pending ledger entries are excluded from the cash balance."}
            </div>

            <section className="management-card">
                <div className="p-3">
                    <h5 className="fw-bold mb-0">
                        {withdrawalMode
                            ? "Withdrawal History"
                            : "Transaction History"}
                    </h5>
                </div>

                <div className="management-filters">

                    <input
                        type="search"
                        className="form-control"
                        aria-label="Search financial records"
                        placeholder="Search records..."
                        value={filters.search}
                        onChange={event =>
                            changeFilter("search", event.target.value)
                        }
                    />

                    <select
                        className="form-select"
                        aria-label="Filter status"
                        value={filters.status}
                        onChange={event =>
                            changeFilter("status", event.target.value)
                        }
                    >
                        <option value="">All Statuses</option>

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
                            aria-label="Filter withdrawal method"
                            value={filters.method}
                            onChange={event =>
                                changeFilter("method", event.target.value)
                            }
                        >
                            <option value="">All Methods</option>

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
                                aria-label="Filter direction"
                                value={filters.direction}
                                onChange={event =>
                                    changeFilter(
                                        "direction",
                                        event.target.value
                                    )
                                }
                            >
                                <option value="">All Directions</option>
                                <option value="credit">Credit</option>
                                <option value="debit">Debit</option>
                            </select>

                            <select
                                className="form-select"
                                aria-label="Filter transaction type"
                                value={filters.type}
                                onChange={event =>
                                    changeFilter("type", event.target.value)
                                }
                            >
                                <option value="">All Types</option>

                                {transactionTypes.map(type => (
                                    <option key={type} value={type}>
                                        {formatLabel(type)}
                                    </option>
                                ))}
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
                        Reset
                    </button>
                </div>

                <div className="table-responsive">
                    <table className="table management-table">
                        <thead>
                            <tr>
                                {columns.map(column => (
                                    <th key={column} scope="col">
                                        {column}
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
                                            ? "Loading financial records..."
                                            : error
                                                ? "Unable to load records."
                                                : !businessId
                                                    ? "Select a business."
                                                    : "No records found."}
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
                                            title="View details"
                                            aria-label={
                                                `View record ${record.id}`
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
                    </table>
                </div>

                {businessId && !loading && !error && (
                    <ManagementPagination
                        pagination={pagination}
                        loading={loading}
                        onChange={setPage}
                        entity={
                            withdrawalMode
                                ? "withdrawals"
                                : "transactions"
                        }
                    />
                )}
            </section>

            {modal?.mode === "details" && (
                <FinanceDetailsModal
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
                    business={business}
                    wallet={wallet}
                    onClose={closeWithdrawal}
                    onSaved={saved}
                />
            )}
        </div>
    );
}