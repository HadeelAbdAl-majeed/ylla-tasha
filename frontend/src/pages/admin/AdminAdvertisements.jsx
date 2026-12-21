import { useEffect, useState } from "react";

import {
    Megaphone,
    Clock,
    CircleCheck,
    CircleX,
    Eye,
    RotateCcw
} from "lucide-react";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementPagination from "../../components/management/ManagementPagination";
import AdminAdvertisementModal from "../../components/management/AdminAdvertisementModal";

import {
    advertisementStatuses,
    advertisementTypes,
    advertisementPrices,
    emptyAdvertisementFilters,
    makeAdvertisementParams,
    validateAdvertisementDates,
    advertisementBadge,
    paymentState,
    deliveryState,
    approvalError,
    advertisementCTR
} from "../../utils/adminAdvertisementRules";

import {
    formatMoney,
    formatDate,
    formatLabel
} from "../../utils/adminPaymentRules";

import {
    getAdminAdvertisements
} from "../../services/adminAdvertisementService";

import { getApiError } from "../../utils/management";

export default function AdminAdvertisements() {
    const [filters, setFilters] = useState(emptyAdvertisementFilters);
    const [page, setPage] = useState(1);
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [selected, setSelected] = useState(null);
    const [version, setVersion] = useState(0);
    const [now, setNow] = useState(() => Date.now());

    const dateError = validateAdvertisementDates(
        filters.date_from,
        filters.date_to
    );

    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 1000);

        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        if (dateError) return;

        const controller = new AbortController();

        const timer = setTimeout(async () => {
            try {
                const response = await getAdminAdvertisements(
                    makeAdvertisementParams(filters, page),
                    controller.signal
                );

                if (controller.signal.aborted) return;

                const lastPage = response.data?.last_page ?? 1;

                if (page > lastPage) {
                    setPage(lastPage);
                    return;
                }

                setResult(response);
                setLoading(false);
            } catch (requestError) {
                if (!controller.signal.aborted) {
                    setError(getApiError(
                        requestError,
                        "Unable to load advertisements."
                    ));

                    setLoading(false);
                }
            }
        }, 350);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [filters, page, version, dateError]);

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
        setFilters({ ...emptyAdvertisementFilters });
        setPage(1);
        setSuccess("");
        refresh();
    }

    function handleSuccess(status) {
        setSelected(null);
        setSuccess(`Advertisement ${status} successfully.`);
        refresh();
    }

    const stats = result?.statistics ?? {};
    const pagination = result?.data;
    const advertisements = pagination?.data ?? [];
    const blocked = loading || Boolean(error || dateError);

    return (
        <div className="management-page">
            <header className="dashboard-header">
                <div className="dashboard-header-content">
                    <span className="dashboard-welcome">
                        YLLA-TASHA ADMIN PORTAL
                    </span>

                    <h1>Advertisements Management</h1>

                    <p>
                        Review advertising requests and monitor
                        campaign activity across the platform.
                    </p>
                </div>
            </header>

            <div className="dashboard-statistics mb-4">
                {[
                    ["Total Advertisements", stats.total, Megaphone, "green"],
                    ["Pending Review", stats.pending, Clock, "gold"],
                    ["Approved", stats.approved, CircleCheck, "green"],
                    ["Rejected", stats.rejected, CircleX, "gold"]
                ].map(([label, value, Icon, color]) => (
                    <DashboardStatCard
                        key={label}
                        label={label}
                        value={value ?? 0}
                        icon={Icon}
                        color={color}
                        description="Advertisement records"
                    />
                ))}
            </div>

            <section className="dashboard-card mb-4">
                <h5 className="mb-3">Advertising Packages</h5>

                <div className="row g-3">
                    {advertisementTypes.map(type => (
                        <div className="col-sm-6 col-xl-3" key={type}>
                            <div className="border rounded p-3 h-100">
                                <Megaphone size={20} />

                                <h6 className="mt-3">
                                    {formatLabel(type)}
                                </h6>

                                <h4>{formatMoney(advertisementPrices[type])}</h4>

                                <small className="text-muted">
                                    7-day campaign
                                </small>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {success && (
                <div className="alert alert-success" role="status">
                    {success}
                </div>
            )}

            <section className="dashboard-card mb-4">
                <div className="row g-3">
                    <div className="col-lg-4">
                        <label
                            htmlFor="advertisement-search"
                            className="form-label"
                        >
                            Search
                        </label>

                        <input
                            id="advertisement-search"
                            className="form-control"
                            placeholder="Title, business or ID"
                            maxLength={200}
                            value={filters.search}
                            onChange={event =>
                                changeFilter("search", event.target.value)}
                        />
                    </div>

                    {[
                        ["status", "Status", advertisementStatuses],
                        ["type", "Type", advertisementTypes]
                    ].map(([key, label, options]) => (
                        <div className="col-lg-4" key={key}>
                            <label
                                className="form-label"
                                htmlFor={`advertisement-${key}`}
                            >
                                {label}
                            </label>

                            <select
                                id={`advertisement-${key}`}
                                className="form-select"
                                value={filters[key]}
                                onChange={event =>
                                    changeFilter(key, event.target.value)}
                            >
                                <option value="">All</option>

                                {options.map(option => (
                                    <option key={option} value={option}>
                                        {formatLabel(option)}
                                    </option>
                                ))}
                            </select>
                        </div>
                    ))}

                    {[
                        ["date_from", "Campaign Start From"],
                        ["date_to", "Campaign Start To"]
                    ].map(([key, label]) => (
                        <div className="col-md-4" key={key}>
                            <label
                                className="form-label"
                                htmlFor={`advertisement-${key}`}
                            >
                                {label}
                            </label>

                            <input
                                id={`advertisement-${key}`}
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
                            <RotateCcw size={16} /> Reset
                        </button>

                        <button
                            className="management-btn-secondary"
                            disabled={Boolean(dateError)}
                            onClick={refresh}
                        >
                            Refresh
                        </button>
                    </div>
                </div>

                {dateError && (
                    <div className="text-danger mt-3" role="alert">
                        {dateError}
                    </div>
                )}
            </section>

            <section className="dashboard-card">
                <h5 className="mb-3">Advertisement Requests</h5>

                {error && (
                    <div className="alert alert-danger" role="alert">
                        {error}
                    </div>
                )}

                <div className="table-responsive">
                    <table className="table management-table align-middle">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Advertisement</th>
                                <th>Business</th>
                                <th>Type</th>
                                <th>Price</th>
                                <th>Status</th>
                                <th>Payment</th>
                                <th>Campaign Start</th>
                                <th>CTR</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {blocked || !advertisements.length ? (
                                <tr>
                                    <td colSpan={10} className="text-center py-5">
                                        {dateError
                                            ? "Correct the date filters."
                                            : loading
                                                ? "Loading advertisements..."
                                                : error
                                                    ? "Unable to load records."
                                                    : "No advertisements found."}
                                    </td>
                                </tr>
                            ) : advertisements.map(ad => {
                                const approvalIssue = approvalError(ad, now);
                                const payment = paymentState(ad);

                                return (
                                    <tr key={ad.id}>
                                        <td>#{ad.id}</td>

                                        <td>
                                            <strong>{ad.title_en}</strong>
                                        </td>

                                        <td>{ad.business?.name_en ?? "—"}</td>

                                        <td>{formatLabel(ad.type)}</td>

                                        <td>{formatMoney(ad.price)}</td>

                                        <td>
                                            <span className={`badge text-bg-${advertisementBadge(ad.status)}`}>
                                                {formatLabel(ad.status)}
                                            </span>

                                            {ad.status === "active" && (
                                                <small className="d-block text-muted mt-1">
                                                    {formatLabel(deliveryState(ad, now))}
                                                </small>
                                            )}
                                        </td>

                                        <td>
                                            <span className={`badge text-bg-${payment === "paid" ? "success" : payment === "unpaid" ? "secondary" : "warning"}`}>
                                                {formatLabel(payment)}
                                            </span>
                                        </td>

                                        <td>{formatDate(ad.starts_at)}</td>

                                        <td>{advertisementCTR(ad)}</td>

                                        <td>
                                            <div className="d-flex flex-wrap gap-2">
                                                <button
                                                    className="management-btn-secondary"
                                                    aria-label={`View advertisement ${ad.id}`}
                                                    onClick={() =>
                                                        setSelected({ ad, action: "view" })}
                                                >
                                                    <Eye size={16} />
                                                </button>

                                                {ad.status === "pending" && (
                                                    <>
                                                        <button
                                                            className="btn btn-sm btn-outline-success"
                                                            disabled={Boolean(approvalIssue)}
                                                            title={approvalIssue || "Approve"}
                                                            onClick={() =>
                                                                setSelected({ ad, action: "approve" })}
                                                        >
                                                            Approve
                                                        </button>

                                                        <button
                                                            className="btn btn-sm btn-outline-danger"
                                                            disabled={payment !== "unpaid"}
                                                            onClick={() =>
                                                                setSelected({ ad, action: "reject" })}
                                                        >
                                                            Reject
                                                        </button>
                                                    </>
                                                )}
                                            </div>

                                            {ad.status === "pending" && approvalIssue && (
                                                <small className="d-block text-muted mt-2">
                                                    {approvalIssue}
                                                </small>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {!blocked && (
                    <ManagementPagination
                        pagination={pagination}
                        loading={loading}
                        entity="advertisements"
                        onChange={nextPage => {
                            setPage(nextPage);
                            setLoading(true);
                            setError("");
                        }}
                    />
                )}
            </section>

            {selected && (
                <AdminAdvertisementModal
                    ad={selected.ad}
                    action={selected.action}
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