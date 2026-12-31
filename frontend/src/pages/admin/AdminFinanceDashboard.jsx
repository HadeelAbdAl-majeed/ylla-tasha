import useAdminCatalogLanguage from "../../hooks/useAdminCatalogLanguage";
import { financeText, recordScopeLabel } from "../../utils/adminFinancePresentation.mjs";
import { useEffect, useState } from "react";

import {
    Wallet,
    CreditCard,
    Banknote,
    TrendingUp,
    Undo2,
    Clock,
    CircleCheck,
    Megaphone,
    Receipt,
    RefreshCw,
    ChartNoAxesColumnIncreasing,
} from "lucide-react";

import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    ArcElement,
    Tooltip,
    Legend,
    Filler,
} from "chart.js";

import { Line, Doughnut } from "react-chartjs-2";

import {
    getAdminFinanceDashboard,
} from "../../services/adminFinanceService";

import {
    formatMoney,
    paymentType,
    formatStatus,
    paymentBadge,
    formatDate,
    chartNumber,
} from "../../utils/adminFinanceRules";

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    ArcElement,
    Tooltip,
    Legend,
    Filler
);

const cards = [
    ["Known sandbox gross","sandbox_gross_payments",CreditCard,"gold","Identified sandbox workflow records"],
    ["Unverified gross","unverified_gross_payments",CreditCard,"green","Records not identified as sandbox; not proof of a real transfer"],
    [
        "Gross Payments",
        "gross_payments",
        CreditCard,
        "green",
        "Collected payments before refunds",
    ],
    [
        "Settled Commissions",
        "settled_commissions",
        TrendingUp,
        "gold",
        "Commission recorded in the ledger",
    ],
    [
        "Owner Wallet Balance",
        "owner_wallet_balance",
        Wallet,
        "green",
        "Cash ledger balance before reservations",
    ],
    [
        "Total Refunds",
        "total_refunds",
        Undo2,
        "gold",
        "Successfully processed refunds",
    ],
    [
        "Subscription Payments",
        "subscription_payments",
        Receipt,
        "green",
        "Gross subscription collections",
    ],
    [
        "Advertisement Payments",
        "advertisement_payments",
        Megaphone,
        "gold",
        "Gross advertisement collections",
    ],
    [
        "Pending Withdrawals",
        "pending_withdrawals",
        Clock,
        "green",
        "Pending withdrawal requests",
    ],
    [
        "Completed Withdrawals",
        "completed_withdrawals",
        Banknote,
        "gold",
        "Completed owner withdrawals",
    ],
];

const statusColors = {
    paid: "#197653",
    pending: "#D9A441",
    refunded: "#64776D",
    partially_refunded: "#DFA76A",
    failed: "#DC6262",
    cancelled: "#ADB5BD",
};

function FinancialCard({
    label,
    value,
    icon: Icon,
    color,
    description,
}) {
    return (
        <article className={`dashboard-stat-card stat-card-${color}`}>
            <div className="stat-card-icon">
                <Icon size={30} aria-hidden="true" />
            </div>

            <div className="stat-card-content">
                <span className="stat-card-label">
                    {label}
                </span>

                <h2 style={{
                    fontSize: "clamp(16px, 1.5vw, 24px)",
                    overflowWrap: "anywhere",
                }}>
                    {formatMoney(value)}
                </h2>

                <p>{description}</p>
            </div>
        </article>
    );
}

export default function AdminFinanceDashboard() {
    const {language,toggleLanguage}=useAdminCatalogLanguage();
    const t=text=>financeText(language,text);
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [version, setVersion] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        async function load() {
            try {
                const result =
                    await getAdminFinanceDashboard(
                        controller.signal
                    );

                if (controller.signal.aborted) return;

                setData(result);
                setError("");
            } catch {
                if (controller.signal.aborted) return;

                setData(null);
                setError(
                    "Unable to load financial data. Please try again."
                );
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        load();

        return () => controller.abort();
    }, [version]);

    function refresh() {
        setLoading(true);
        setError("");
        setData(null);
        setVersion(previous => previous + 1);
    }

    const statistics = data?.statistics ?? {};
    const activity = data?.activity ?? [];
    const payments = data?.recent_payments ?? [];

    const statuses = Object.entries(
        data?.payment_statuses ?? {}
    ).map(([status, total]) => ({
        status,
        total: chartNumber(total),
        color: statusColors[status] ?? "#ADB5BD",
    }));

    const total = statuses.reduce(
        (sum, item) => sum + item.total,
        0
    );

    const activityData = {
        labels: activity.map(item => item.label),
        datasets: [
            {
                label: t("Gross Payments"),
                data: activity.map(item =>
                    chartNumber(item.payments)
                ),
                borderColor: "#197653",
                backgroundColor: "rgba(25,118,83,0.10)",
                fill: true,
                tension: 0.3,
                pointRadius: 2,
            },
            {
                label: t("Refunds"),
                data: activity.map(item =>
                    chartNumber(item.refunds)
                ),
                borderColor: "#D9A441",
                tension: 0.3,
                pointRadius: 2,
            },
        ],
    };

    const activityOptions = {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
            mode: "index",
            intersect: false,
        },
        scales: {
            x: {
                grid: { display: false },
                ticks: {
                    maxTicksLimit: 7,
                    maxRotation: 0,
                },
            },
            y: {
                beginAtZero: true,
                ticks: {
                    callback: value => `${value} JOD`,
                },
            },
        },
        plugins: {
            tooltip: {
                callbacks: {
                    label: context =>
                        `${context.dataset.label}: ${formatMoney(context.raw)}`,
                },
            },
        },
    };

    const statusData = {
        labels: total
            ? statuses.map(item => t(formatStatus(item.status)))
            : [t("No Payments")],
        datasets: [{
            data: total
                ? statuses.map(item => item.total)
                : [1],
            backgroundColor: total
                ? statuses.map(item => item.color)
                : ["#E8EEE9"],
            borderColor: "#FFFFFF",
            borderWidth: 3,
        }],
    };

    return (
        <div className="dashboard-page" lang={language} dir={language==="ar"?"rtl":"ltr"}>

            <header className="dashboard-header">
                <div className="dashboard-header-content">
                    <span className="dashboard-welcome">
                        {t("YLLA-TASHA ADMIN PORTAL")}
                    </span>

                    <h1>{t("Financial Dashboard")}</h1>

                    <p>
                        {t("Monitor platform collections, refunds, settlements and owner balances.")}
                    </p>
                </div>
                <button type="button" className="management-secondary-btn" onClick={toggleLanguage}>{language==="ar"?"English":"العربية"}</button>
            </header>

            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                <span className="text-muted small">
                    {data
                        ? `${t("Updated:")} ${formatDate(data.generated_at)}`
                        : t("Financial overview — JOD")}
                </span>

                <button
                    type="button"
                    className="management-secondary-btn"
                    disabled={loading}
                    onClick={refresh}
                >
                    <RefreshCw size={16} />
                    {t("Refresh")}
                </button>
            </div>

            {data?.sandbox && (
                <div className="alert alert-warning" role="status">
                    {t("Sandbox environment. Recorded payments, refunds and withdrawals are not proof of real bank transfers.")}
                </div>
            )}

            {loading && (
                <div className="dashboard-loading" role="status">
                    <div
                        className="spinner-border spinner-border-sm"
                        aria-hidden="true"
                    />
                    {t("Loading financial data...")}
                </div>
            )}

            {error && (
                <div className="alert alert-danger" role="alert">
                    {t(error)}

                    <button
                        type="button"
                        className="btn btn-sm btn-outline-danger ms-3"
                        onClick={refresh}
                    >
                        {t("Try Again")}
                    </button>
                </div>
            )}

            <p className="text-muted small">{t("All figures are recorded values, not verified bank balances.")}</p>
            <div className="dashboard-statistics">
                {cards.map(
                    ([label, key, Icon, color, description]) => (
                        <FinancialCard
                            key={key}
                            label={t(label)}
                            value={statistics[key]}
                            icon={Icon}
                            color={color}
                            description={t(description)}
                        />
                    )
                )}
            </div>

            <section className="dashboard-card mb-3">
                <div className="dashboard-card-header">
                    <div>
                        <h3>
                            <CircleCheck size={18} />
                            {t("Booking Settlement Overview")}
                        </h3>

                        <p>
                            {t("Recorded settlement amounts and booking collections")}
                        </p>
                    </div>
                </div>

                <div className="table-responsive">
                    <table className="table dashboard-table">
                        <tbody>
                            <tr>
                                <th scope="row">{t("Booking Payments")}</th>
                                <td>
                                    {formatMoney(
                                        statistics.booking_payments
                                    )}
                                </td>
                            </tr>

                            <tr>
                                <th scope="row">{t("Settled Booking Revenue")}</th>
                                <td>
                                    {formatMoney(
                                        statistics.settled_booking_revenue
                                    )}
                                </td>
                            </tr>

                            <tr>
                                <th scope="row">{t("Settled Bookings")}</th>
                                <td>
                                    {statistics.settled_bookings ?? "—"}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>

            <div className="dashboard-charts">

                <section className="dashboard-card">
                    <div className="dashboard-card-header">
                        <div>
                            <h3>
                                <ChartNoAxesColumnIncreasing size={18} />
                                {t("Financial Activity")}
                            </h3>

                            <p>{t("Last 30 days")}</p>
                        </div>
                    </div>

                    <div className="dashboard-chart-container">
                        {data && (
                            <Line
                                data={activityData}
                                options={activityOptions}
                                role="img"
                                aria-label={t("Daily payments and refunds")}
                            />
                        )}
                    </div>
                </section>

                <section className="dashboard-card">
                    <div className="dashboard-card-header">
                        <div>
                            <h3>
                                <CreditCard size={18} />
                                {t("Payment Status")}
                            </h3>

                            <p>{t("All JOD payment records")}</p>
                        </div>
                    </div>

                    <div className="booking-status-layout">

                        <div className="booking-doughnut">
                            {data && (
                                <Doughnut
                                    data={statusData}
                                    options={{
                                        responsive: true,
                                        maintainAspectRatio: false,
                                        cutout: "76%",
                                        plugins: {
                                            legend: { display: false },
                                            tooltip: {
                                                enabled: total > 0,
                                            },
                                        },
                                    }}
                                    role="img"
                                    aria-label={t("Payment status distribution")}
                                />
                            )}

                            <div className="doughnut-center">
                                <strong>
                                    {data ? total : "—"}
                                </strong>

                                <span>{t("Total Payments")}</span>
                            </div>
                        </div>

                        <div className="booking-status-legend">
                            {statuses.map(item => (
                                <div
                                    className="status-legend-item"
                                    key={item.status}
                                >
                                    <span
                                        className="status-legend-dot"
                                        style={{
                                            backgroundColor: item.color,
                                        }}
                                    />

                                    <span className="status-legend-label">
                                        {t(formatStatus(item.status))}
                                    </span>

                                    <span className="status-legend-value">
                                        {item.total}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            </div>

            <section className="dashboard-card recent-bookings-card">
                <div className="dashboard-card-header">
                    <div>
                        <h3>
                            <Receipt size={18} />
                            {t("Recent Payments")}
                        </h3>

                        <p>{t("Latest ten JOD payment records")}</p>
                    </div>
                </div>

                <div className="table-responsive">
                    <table className="table dashboard-table align-middle">
                        <thead>
                            <tr>
                                {[
                                    "Reference",
                                    "Type",
                                    "Amount",
                                    "Provider",
                                    "Status",
                                    "Paid At",
                                    "Record Scope",
                                ].map(label => (
                                    <th key={label} scope="col">
                                        {t(label)}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {!payments.length ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="text-center text-muted py-4"
                                    >
                                        {loading
                                            ? t("Loading payments...")
                                            : error
                                                ? t("Unable to load payments.")
                                                : t("No payments found.")}
                                    </td>
                                </tr>
                            ) : payments.map(payment => (
                                <tr key={payment.id}>
                                    <td>#{payment.id}</td>

                                    <td>{t(paymentType(payment))}</td>

                                    <td>
                                        {formatMoney(payment.amount)}
                                    </td>

                                    <td>
                                        {t(formatStatus(payment.provider))}
                                    </td>

                                    <td>
                                        <span className={`badge ${paymentBadge(payment.status)}`}>
                                            {t(formatStatus(payment.status))}
                                        </span>
                                    </td>

                                    <td>
                                        {formatDate(payment.paid_at)}
                                    </td>
                                    <td>{t(recordScopeLabel(payment.record_scope))}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            <p className="text-muted small mt-3">
                {t("Gross collections are not net platform profit. All amounts are denominated in JOD.")}
            </p>

        </div>
    );
}
