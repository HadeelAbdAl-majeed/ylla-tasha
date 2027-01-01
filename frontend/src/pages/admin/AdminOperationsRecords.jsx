import useDashboardLanguage from "../../hooks/useDashboardLanguage";
import { dashboardText } from "../../utils/dashboardText.mjs";
import CompactDashboardTable from "../../components/management/CompactDashboardTable";
import AdminLedger from "./AdminLedger";
import { useEffect, useState } from "react";
import AdminAvailability from "./AdminAvailability";
import AdminOffers from "./AdminOffers";
import AdminModeration from "./AdminModeration";
import AdminOutingPlanner from "./AdminOutingPlanner";

import {
    Eye,
    ShieldCheck,
    Layers,
    RotateCcw
} from "lucide-react";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";
import ManagementPagination from "../../components/management/ManagementPagination";
import OperationsActionModal from "../../components/management/OperationsActionModal";

import {
    modules,
    label,
    readValue,
    badgeColor,
    actionOptions,
    makeParams
} from "../../utils/adminOperationsRules";

import {
    getOperationsRecords
} from "../../services/adminOperationsService";

import {
    formatDate,
    formatMoney
} from "../../utils/adminPaymentRules";

import { getApiError } from "../../utils/management";

function Cell({ record, field, format }) {
    const value = readValue(record, field);

    if (value == null || value === "") return "—";

    if (format === "date") return formatDate(value);

    if (format === "money") {
        return formatMoney(value, record.currency ?? "JOD");
    }

    if (format === "label") return label(value);

    if (format === "type") {
        return String(value).split("\\").pop();
    }

    if (format === "badge") {
        return (
            <span className={`badge text-bg-${badgeColor(value)}`}>
                {label(value)}
            </span>
        );
    }

    return String(value);
}

export default function AdminOperationsRecords({ kind }) {
    if (kind === "ledger") return <AdminLedger />;
    if (kind === "availability") return <AdminAvailability />;
    if (kind === "offers") return <AdminOffers />;
    if (kind === "reviews" || kind === "reports") return <AdminModeration key={kind} kind={kind} />;
    if (kind === "trips" || kind === "ai-plans") return <AdminOutingPlanner key={kind} kind={kind} />;
    return <RecordsPage key={kind} kind={kind} />;
}

function RecordsPage({ kind }) {
    const dashboardLocale = useDashboardLanguage();
    const config = modules[kind];

    const [filters, setFilters] = useState({});
    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [version, setVersion] = useState(0);
    const [selected, setSelected] = useState(null);
    const [action, setAction] = useState(null);

    const invalidFilter = config.filters.some(key => {
        const value = String(filters[key] ?? "").trim();

        return value && !/^[1-9]\d{0,17}$/.test(value);
    });

    useEffect(() => {
        if (invalidFilter) return;

        const controller = new AbortController();

        const timer = setTimeout(async () => {
            try {
                const data = await getOperationsRecords(
                    kind,
                    makeParams(kind, filters, page),
                    controller.signal
                );

                if (controller.signal.aborted) return;

                if (page > data.last_page) {
                    setPage(Math.max(1, data.last_page));
                    return;
                }

                setPagination(data);
                setLoading(false);
            } catch (requestError) {
                if (controller.signal.aborted) return;

                setError(getApiError(
                    requestError,
                    "Unable to load records."
                ));

                setLoading(false);
            }
        }, 350);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [kind, filters, page, version, invalidFilter]);

    function refresh() {
        setLoading(true);
        setError("");
        setVersion(previous => previous + 1);
    }

    function changeFilter(key, value) {
        setFilters(previous => ({
            ...previous,
            [key]: value
        }));

        setPage(1);
        setLoading(true);
        setError("");
    }

    function reset() {
        setFilters({});
        setPage(1);
        refresh();
    }

    const records = pagination?.data ?? [];
    const blocked = loading || Boolean(error) || invalidFilter;

    return (
        <div className="management-page">
            <header className="dashboard-header">
                <div className="dashboard-header-content">
                    <span className="dashboard-welcome">{dashboardText(dashboardLocale, "YLLA-TASHA ADMIN PORTAL")}</span>

                    <h1>{dashboardText(dashboardLocale, config.title)}</h1>
                    <p>{dashboardText(dashboardLocale, config.description)}</p>
                </div>
            </header>

            {!blocked && (
                <div className="dashboard-statistics mb-4">
                    <DashboardStatCard
                        label={dashboardText(dashboardLocale, "Matching Records")}
                        value={pagination?.total ?? 0}
                        icon={Layers}
                        color="green"
                        description={dashboardText(dashboardLocale, "Across all matching pages")}
                    />

                    <DashboardStatCard
                        label={dashboardText(dashboardLocale, "Current Page Records")}
                        value={records.length}
                        icon={Layers}
                        color="gold"
                        description={dashboardText(dashboardLocale, "Records on this page")}
                    />
                </div>
            )}

            {success && (
                <div className="alert alert-success" role="status">
                    {success}
                </div>
            )}

            <section className="dashboard-card mb-4">
                <h5 className="mb-3">{dashboardText(dashboardLocale, "Record Filters")}</h5>

                <div className="row g-3">
                    {config.statuses.length > 0 && (
                        <div className="col-md-4">
                            <label
                                htmlFor="record-status"
                                className="form-label"
                            >{dashboardText(dashboardLocale, "Status")}</label>

                            <select
                                id="record-status"
                                className="form-select"
                                value={filters.status ?? ""}
                                onChange={event =>
                                    changeFilter("status", event.target.value)}
                            >
                                <option value="">{dashboardText(dashboardLocale, "All Statuses")}</option>

                                {config.statuses.map(status => (
                                    <option key={status} value={status}>
                                        {dashboardText(dashboardLocale,label(status))}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    {config.filters.map(key => (
                        <div className="col-md-4" key={key}>
                            <label
                                htmlFor={`filter-${key}`}
                                className="form-label"
                            >
                                {label(key)}
                            </label>

                            <input
                                id={`filter-${key}`}
                                className="form-control"
                                inputMode="numeric"
                                maxLength={18}
                                value={filters[key] ?? ""}
                                onChange={event =>
                                    changeFilter(key, event.target.value)}
                            />
                        </div>
                    ))}

                    {Object.entries(config.options ?? {}).map(
                        ([key, values]) => (
                            <div className="col-md-4" key={key}>
                                <label
                                    htmlFor={`option-${key}`}
                                    className="form-label"
                                >
                                    {label(key)}
                                </label>

                                <select
                                    id={`option-${key}`}
                                    className="form-select"
                                    value={filters[key] ?? ""}
                                    onChange={event =>
                                        changeFilter(key, event.target.value)}
                                >
                                    <option value="">{dashboardText(dashboardLocale, "All")}</option>

                                    {values.map(value => (
                                        <option key={value} value={value}>
                                            {label(value)}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )
                    )}

                    <div className="col-md-4 d-flex align-items-end gap-2">
                        <button
                            className="management-btn-secondary"
                            onClick={reset}
                        >
                            <RotateCcw size={16} />{dashboardText(dashboardLocale, "Reset")}</button>

                        <button
                            className="management-btn-secondary"
                            disabled={invalidFilter}
                            onClick={refresh}
                        >{dashboardText(dashboardLocale, "Refresh")}</button>
                    </div>
                </div>

                {invalidFilter && (
                    <div className="text-danger mt-3" role="alert">{dashboardText(dashboardLocale, "Enter a valid positive record ID.")}</div>
                )}
            </section>

            <section className="dashboard-card">
                <h5 className="mb-3">{config.title}</h5>

                {error && (
                    <div className="alert alert-danger" role="alert">
                        {error}
                    </div>
                )}

                <div className="table-responsive">
                    <CompactDashboardTable className="table management-table align-middle">
                        <thead>
                            <tr>
                                {config.columns.map(([field, heading]) => (
                                    <th key={field}>{dashboardText(dashboardLocale,heading)}</th>
                                ))}

                                <th>{dashboardText(dashboardLocale, "Actions")}</th>
                            </tr>
                        </thead>

                        <tbody>
                            {blocked || !records.length ? (
                                <tr>
                                    <td
                                        colSpan={config.columns.length + 1}
                                        className="text-center py-5"
                                    >
                                        {invalidFilter
                                            ? dashboardText(dashboardLocale, "Correct the filters.")
                                            : loading
                                                ? dashboardText(dashboardLocale, "Loading records...")
                                                : error
                                                    ? dashboardText(dashboardLocale, "Unable to load records.")
                                                    : dashboardText(dashboardLocale, "No records found.")}
                                    </td>
                                </tr>
                            ) : records.map(record => (
                                <tr key={record.id}>
                                    {config.columns.map(([field, , format]) => (
                                        <td key={field}>
                                            <div
                                                className="text-break"
                                                style={{
                                                    maxWidth: field === "comment"
                                                        ? "240px"
                                                        : undefined
                                                }}
                                            >
                                                <Cell
                                                    record={record}
                                                    field={field}
                                                    format={format}
                                                />
                                            </div>
                                        </td>
                                    ))}

                                    <td>
                                        <div className="d-flex gap-2">
                                            <button
                                                className="management-btn-secondary"
                                                aria-label={`View record ${record.id}`}
                                                onClick={() => setSelected(record)}
                                            >
                                                <Eye size={16} />
                                            </button>

                                            {actionOptions(kind, record).length > 0 && (
                                                <button
                                                    className="management-btn-secondary"
                                                    aria-label={`Moderate record ${record.id}`}
                                                    onClick={() => setAction(record)}
                                                >
                                                    <ShieldCheck size={16} />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </CompactDashboardTable>
                </div>

                {!blocked && (
                    <ManagementPagination
                        pagination={pagination}
                        loading={loading}
                        onChange={nextPage => {
                            setPage(nextPage);
                            setLoading(true);
                            setError("");
                        }}
                    />
                )}
            </section>

            {selected && (
                <ManagementModal
                    title={`${config.title} — #${selected.id}`}
                    large
                    onClose={() => setSelected(null)}
                >
                    <div className="modal-body">
                        <dl className="row">
                            {[...config.columns, ...config.details].map(
                                ([field, heading, format]) => (
                                    <div
                                        key={field}
                                        className="col-md-6 mb-3"
                                    >
                                        <dt className="small text-muted">
                                            {heading}
                                        </dt>

                                        <dd
                                            className="text-break"
                                            style={{ whiteSpace: "pre-wrap" }}
                                        >
                                            <Cell
                                                record={selected}
                                                field={field}
                                                format={format}
                                            />
                                        </dd>
                                    </div>
                                )
                            )}
                        </dl>
                    </div>

                    <div className="modal-footer">
                        <button
                            className="management-btn-secondary"
                            onClick={() => setSelected(null)}
                        >{dashboardText(dashboardLocale, "Close")}</button>

                        {actionOptions(kind, selected).length > 0 && (
                            <button
                                className="btn btn-success"
                                onClick={() => {
                                    setAction(selected);
                                    setSelected(null);
                                }}
                            >{dashboardText(dashboardLocale, "Manage Status")}</button>
                        )}
                    </div>
                </ManagementModal>
            )}

            {action && (
                <OperationsActionModal
                    kind={kind}
                    record={action}
                    onClose={() => {
                        setAction(null);
                        refresh();
                    }}
                    onSuccess={() => {
                        setAction(null);
                        setSuccess(dashboardText(dashboardLocale, "Administrative decision saved successfully."));
                        refresh();
                    }}
                />
            )}
        </div>
    );
}
