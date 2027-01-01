import CompactDashboardTable from "../../components/management/CompactDashboardTable";
import useAdminCatalogLanguage from "../../hooks/useAdminCatalogLanguage";
import { catalogPageSize, catalogPageSizes } from "../../utils/adminCatalogRules.mjs";
import { monetizationText, monetizationName, monetizationParams } from "../../utils/adminMonetizationPresentation.mjs";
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
    formatLabel as rawLabel
} from "../../utils/adminPaymentRules";

import {
    getAdminAdvertisements
} from "../../services/adminAdvertisementService";

import { getApiError } from "../../utils/management";

export default function AdminAdvertisements() {
    const { language }=useAdminCatalogLanguage();
    const t=text=>monetizationText(language,text);
    const formatLabel=value=>t(rawLabel(value));
    const [perPage,setPerPage]=useState(10);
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
                    monetizationParams(makeAdvertisementParams(filters, page), perPage),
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
        <div className="management-page" lang={language} dir={language==="ar"?"rtl":"ltr"}>
            <header className="dashboard-header">
                <div className="dashboard-header-content">
                    <span className="dashboard-welcome">
                        {t("YLLA-TASHA ADMIN PORTAL")}
                    </span>

                    <h1>{t("Advertisements Management")}</h1>

                    <p>
                        {t("Review advertising requests and monitor campaign activity across the platform.")}
                    </p>
                </div>
                
            </header>

            <p className="text-muted small">{t("Platform totals (not affected by filters)")}</p>
            <div className="dashboard-statistics mb-4">
                {[
                    ["Total Advertisements", stats.total, Megaphone, "green"],
                    ["Pending Review", stats.pending, Clock, "gold"],
                    ["Approved", stats.approved, CircleCheck, "green"],
                    ["Rejected", stats.rejected, CircleX, "gold"]
                ].map(([label, value, Icon, color]) => (
                    <DashboardStatCard
                        key={t(label)}
                        label={t(label)}
                        value={value ?? 0}
                        icon={Icon}
                        color={color}
                        description={t("Advertisement records")}
                    />
                ))}
            </div>

            <section className="dashboard-card mb-4">
                <h5 className="mb-3">{t("Advertising Packages")}</h5>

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
                                    {t("7-day campaign")}
                                </small>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {success && (
                <div className="alert alert-success" role="status">
                    {t(success)}
                </div>
            )}

            <section className="dashboard-card mb-4">
                <div className="row g-3">
                    <div className="col-lg-4">
                        <label
                            htmlFor="advertisement-search"
                            className="form-label"
                        >
                            {t("Search")}
                        </label>

                        <input
                            id="advertisement-search"
                            className="form-control"
                            placeholder={t("Title, business or ID")}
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
                                {t(label)}
                            </label>

                            <select
                                id={`advertisement-${key}`}
                                className="form-select"
                                value={filters[key]}
                                onChange={event =>
                                    changeFilter(key, event.target.value)}
                            >
                                <option value="">{t("All")}</option>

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
                                {t(label)}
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

                    <div className="col-md-3">
                        <label className="form-label" htmlFor="admin-monetization-size">{t("Records per page")}</label>
                        <select className="form-select" id="admin-monetization-size" value={perPage} onChange={event=>{setPerPage(catalogPageSize(event.target.value));setPage(1);refresh();}}>
                            {catalogPageSizes.map(size=><option value={size} key={size}>{size}</option>)}
                        </select>
                    </div>
                    <div className="col-md-4 d-flex align-items-end gap-2">
                        <button
                            className="management-btn-secondary"
                            onClick={reset}
                        >
                            <RotateCcw size={16} /> {t("Reset")}
                        </button>

                        <button
                            className="management-btn-secondary"
                            disabled={Boolean(dateError)}
                            onClick={refresh}
                        >
                            {t("Refresh")}
                        </button>
                    </div>
                </div>

                {dateError && (
                    <div className="text-danger mt-3" role="alert">
                        {t(dateError)}
                    </div>
                )}
            </section>

            <section className="dashboard-card">
                <h5 className="mb-3">{t("Advertisement Requests")}</h5>

                {error && (
                    <div className="alert alert-danger" role="alert">
                        {t(error)}
                    </div>
                )}

                <div className="table-responsive">
                    <CompactDashboardTable primaryColumns={[1, 2, 4, 5, 6]} className="table management-table align-middle">
                        <thead>
                            <tr>
                                <th>{t("ID")}</th>
                                <th>{t("Advertisement")}</th>
                                <th>{t("Business")}</th>
                                <th>{t("Type")}</th>
                                <th>{t("Price")}</th>
                                <th>{t("Status")}</th>
                                <th>{t("Payment")}</th>
                                <th>{t("Campaign Start")}</th>
                                <th>{t("CTR")}</th>
                                <th>{t("Actions")}</th>
                            </tr>
                        </thead>

                        <tbody>
                            {blocked || !advertisements.length ? (
                                <tr>
                                    <td colSpan={10} className="text-center py-5">
                                        {dateError
                                            ? t("Correct the date filters.")
                                            : loading
                                                ? t("Loading advertisements...")
                                                : error
                                                    ? t("Unable to load records.")
                                                    : t("No advertisements found.")}
                                    </td>
                                </tr>
                            ) : advertisements.map(ad => {
                                const approvalIssue = approvalError(ad, now);
                                const payment = paymentState(ad);

                                return (
                                    <tr key={ad.id}>
                                        <td>#{ad.id}</td>

                                        <td>
                                            <strong>{monetizationName(ad,language,"title_en","title_ar")}</strong>
                                        </td>

                                        <td>{monetizationName(ad.business,language)}</td>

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
                                                    aria-label={`${t("View advertisement")} ${ad.id}`}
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
                                                            title={t(approvalIssue || "Approve")}
                                                            onClick={() =>
                                                                setSelected({ ad, action: "approve" })}
                                                        >
                                                            {t("Approve")}
                                                        </button>

                                                        <button
                                                            className="btn btn-sm btn-outline-danger"
                                                            disabled={payment !== "unpaid"}
                                                            onClick={() =>
                                                                setSelected({ ad, action: "reject" })}
                                                        >
                                                            {t("Reject")}
                                                        </button>
                                                    </>
                                                )}
                                            </div>

                                            {ad.status === "pending" && approvalIssue && (
                                                <small className="d-block text-muted mt-2">
                                                    {t(approvalIssue)}
                                                </small>
                                            )}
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
                    language={language}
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
