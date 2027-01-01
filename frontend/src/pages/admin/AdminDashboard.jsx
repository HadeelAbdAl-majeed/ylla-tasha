import CompactDashboardTable from "../../components/management/CompactDashboardTable";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  Building2,
  BriefcaseBusiness,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  CircleCheck,
  ArrowRight,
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

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import { getAdminDashboard } from "../../services/adminDashboardService";
import { normalizeAdminDashboard, queueItems } from "../../utils/adminDashboardRules.mjs";
import useAdminCatalogLanguage from "../../hooks/useAdminCatalogLanguage";
import "../../styles/legacy/admin/admin-overview.css";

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

const statusConfig = {
  pending_payment: {
    label: "Pending Payment",
    color: "#D9A441",
    badge: "text-bg-warning",
  },
  confirmed: {
    label: "Confirmed",
    color: "#197653",
    badge: "text-bg-success",
  },
  completed: {
    label: "Completed",
    color: "#0B392D",
    badge: "text-bg-primary",
  },
  cancelled: {
    label: "Cancelled",
    color: "#DC6262",
    badge: "text-bg-danger",
  },
  expired: {
    label: "Expired",
    color: "#ADB5BD",
    badge: "text-bg-secondary",
  },
  no_show: {
    label: "No Show",
    color: "#64776D",
    badge: "text-bg-dark",
  },
};

function getStatus(status, ar) {
  const arabic = { pending_payment: "بانتظار الدفع", confirmed: "مؤكد", completed: "مكتمل", cancelled: "ملغى", expired: "منتهي", no_show: "عدم الحضور" };
  if (Object.hasOwn(statusConfig, status)) return { ...statusConfig[status], label: ar ? arabic[status] : statusConfig[status].label };
  return {
    label: String(status ?? "unknown")
      .replaceAll("_", " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase()),
    color: "#ADB5BD",
    badge: "text-bg-secondary",
  };
}

function getInitials(name) {
  return typeof name === "string" && name.trim()
    ? name.trim().split(/\s+/).slice(0, 2)
        .map((part) => Array.from(part)[0])
        .join("").toUpperCase()
    : "?";
}

const activityOptions = {
  responsive: true,
  maintainAspectRatio: false,

  interaction: {
    mode: "index",
    intersect: false,
  },

  plugins: {
    legend: { display: false },

    tooltip: {
      backgroundColor: "#0B392D",
      titleColor: "#FFFFFF",
      bodyColor: "#FFFFFF",
      padding: 12,
      cornerRadius: 8,
      displayColors: false,
    },
  },

  scales: {
    x: {
      grid: { display: false },
      border: { display: false },
      ticks: {
        color: "#718078",
        maxTicksLimit: 7,
        maxRotation: 0,
        font: { size: 10 },
      },
    },

    y: {
      beginAtZero: true,
      border: { display: false },
      grid: { color: "#E8EEE9" },
      ticks: {
        color: "#718078",
        precision: 0,
        font: { size: 10 },
      },
    },
  },
};

export default function AdminDashboard() {
  const { language } = useAdminCatalogLanguage();
  const ar = language === "ar";
  const t = (en, arabic) => ar ? arabic : en;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestVersion, setRequestVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDashboard() {
      try {
        const result = await getAdminDashboard(controller.signal);

        if (!controller.signal.aborted) {
          setData(normalizeAdminDashboard(result));
          setError("");
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Dashboard API Error:", error);
          setError("Unable to load dashboard data. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => controller.abort();
  }, [requestVersion]);

  function retry() {
    setLoading(true);
    setError("");
    setRequestVersion((version) => version + 1);
  }

  const statistics = data?.statistics ?? {};
  const activity = data?.booking_activity ?? [];
  const bookings = data?.recent_bookings ?? [];

  const statuses = Object.entries(data?.booking_status ?? {}).map(
    ([status, count]) => ({
      status,
      count: Number(count),
      ...getStatus(status, ar),
    })
  );

  const total = statuses.reduce(
    (sum, item) => sum + item.count,
    0
  );

  const activityData = {
    labels: activity.map((item) => item.label),

    datasets: [{
      label: t("Bookings", "الحجوزات"),
      data: activity.map((item) => Number(item.total)),
      borderColor: "#197653",

      backgroundColor: ({ chart }) => {
        const area = chart.chartArea;

        if (!area) {
          return "rgba(25, 118, 83, 0.12)";
        }

        const gradient = chart.ctx.createLinearGradient(
          0, area.top, 0, area.bottom
        );

        gradient.addColorStop(0, "rgba(25, 118, 83, 0.25)");
        gradient.addColorStop(1, "rgba(25, 118, 83, 0.01)");

        return gradient;
      },

      fill: true,
      tension: 0.35,
      borderWidth: 2.5,
      pointRadius: 0,
      pointHoverRadius: 5,
      pointBackgroundColor: "#197653",
      pointBorderColor: "#FFFFFF",
      pointBorderWidth: 2,
    }],
  };

  const statusData = {
    labels: total > 0
      ? statuses.map((item) => item.label)
      : [t("No Bookings", "لا توجد حجوزات")],

    datasets: [{
      data: total > 0
        ? statuses.map((item) => item.count)
        : [1],

      backgroundColor: total > 0
        ? statuses.map((item) => item.color)
        : ["#E8EEE9"],

      borderColor: "#FFFFFF",
      borderWidth: 3,
      hoverOffset: total > 0 ? 4 : 0,
    }],
  };

  const statusOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "76%",

    plugins: {
      legend: { display: false },

      tooltip: {
        enabled: total > 0,
        backgroundColor: "#0B392D",
        padding: 10,

        callbacks: {
          label(context) {
            const count = Number(context.raw);
            const percentage = total > 0 ? count / total * 100 : 0;

            return `${context.label}: ${count} (${percentage.toFixed(1)}%)`;
          },
        },
      },
    },
  };

  return (
    <div className="dashboard-page yt-admin-overview" lang={language} dir={ar ? "rtl" : "ltr"}>

      <header className="dashboard-header">
        <div className="dashboard-header-content">
          <span className="dashboard-welcome">
            {t("YLLA-TASHA ADMIN PORTAL", "يلا طشة | بوابة الإدارة")}
          </span>

          <h1>{t("Dashboard Overview", "نظرة عامة")}</h1>

          <p>
            {t("Monitor platform activity and manage tourism operations.", "تابع نشاط المنصة وأدر العمليات السياحية.")}
          </p>
        </div>
        <div className="yt-admin-overview-actions">
          
          <button className="btn btn-outline-success btn-sm" type="button" onClick={retry} disabled={loading}>{t("Refresh", "تحديث")}</button>
        </div>
      </header>

      {loading && (
        <div className="dashboard-loading" role="status">
          <div className="spinner-border spinner-border-sm"
               aria-hidden="true" />
          <span>{t("Loading dashboard data...", "جارٍ تحميل البيانات...")}</span>
        </div>
      )}

      {error && (
        <div className="alert alert-danger" role="alert">
          {t(error, "تعذر تحميل بيانات لوحة التحكم. حاول مجدداً.")}
          {data && <span> {t("Showing the last successful result.", "يتم عرض آخر بيانات تم تحميلها بنجاح.")}</span>}
          <button
            type="button"
            className="btn btn-sm btn-outline-danger ms-3"
            onClick={retry}
          >
            {t("Try Again", "إعادة المحاولة")}
          </button>
        </div>
      )}

      <div className="dashboard-statistics">

        <DashboardStatCard
          label={t("Total Users", "إجمالي المستخدمين")}
          value={statistics.total_users}
          icon={Users}
          color="green"
          description={t("Registered users", "المستخدمون المسجلون")}
        />

        <DashboardStatCard
          label={t("Total Businesses", "إجمالي المنشآت")}
          value={statistics.total_businesses}
          icon={Building2}
          color="gold"
          description={t("Registered businesses", "المنشآت المسجلة")}
        />

        <DashboardStatCard
          label={t("Total Services", "إجمالي الخدمات")}
          value={statistics.total_services}
          icon={BriefcaseBusiness}
          color="green"
          description={t("Platform services", "خدمات المنصة")}
        />

        <DashboardStatCard
          label={t("Total Bookings", "إجمالي الحجوزات")}
          value={statistics.total_bookings}
          icon={CalendarDays}
          color="gold"
          description={t("All booking records", "جميع سجلات الحجوزات")}
        />

      </div>

      <section className="dashboard-card yt-admin-worklist" aria-label={t("Work queue", "قائمة المتابعة")}>
        <div className="dashboard-card-header">
          <div><h3>{t("Needs attention", "تحتاج إلى متابعة")}</h3><p>{t("Open the relevant module to review pending work.", "انتقل إلى القسم المناسب لمراجعة الطلبات.")}</p></div>
        </div>
        <div className="yt-admin-worklist-grid">
          {queueItems.map(item => {
            const count = data?.action_queue[item.key];
            return <Link key={item.key} to={item.path} className="yt-admin-work-item">
              <span>{ar ? item.ar : item.en}</span>
              <strong>{count == null ? "—" : count.toLocaleString(language === "ar" ? "ar-JO" : "en-US")}</strong>
              <span className="yt-admin-work-link">{t("Open module", "فتح القسم")} <ArrowRight size={15} aria-hidden="true"/></span>
            </Link>;
          })}
        </div>
      </section>

      <div className="dashboard-charts">

        <section className="dashboard-card">
          <div className="dashboard-card-header">
            <div>
              <h3>
                <ChartNoAxesColumnIncreasing size={18} />
                {t("Booking Activity", "نشاط الحجوزات")}
              </h3>
              <p>{t("Daily booking activity", "النشاط اليومي للحجوزات")}</p>
            </div>

            <span className="dashboard-period">
              <CalendarDays size={14} />
              {t("Last 30 Days", "آخر 30 يوماً")}
            </span>
          </div>

          <div className="dashboard-chart-container">
            {activity.length > 0 ? (
              <Line
                data={activityData}
                options={activityOptions}
                role="img"
                aria-label={t("Daily booking activity chart", "مخطط النشاط اليومي للحجوزات")}
              />
            ) : <p className="yt-admin-chart-empty">{loading ? t("Loading…", "جارٍ التحميل…") : t("No activity data available.", "لا تتوفر بيانات النشاط.")}</p>}
          </div>
        </section>

        <section className="dashboard-card">
          <div className="dashboard-card-header">
            <div>
              <h3>
                <CircleCheck size={18} />
                {t("Booking Status", "حالات الحجوزات")}
              </h3>
              <p>{t("Distribution by booking status", "توزيع الحجوزات حسب الحالة")}</p>
            </div>
          </div>

          <div className="booking-status-layout">

            <div className="booking-doughnut">
              {data && Object.keys(data.booking_status).length > 0 && (
                <Doughnut
                  data={statusData}
                  options={statusOptions}
                  role="img"
                  aria-label={t("Booking status distribution chart", "مخطط توزيع حالات الحجوزات")}
                />
              )}

              <div className="doughnut-center">
                <strong>
                  {data && Object.keys(data.booking_status).length > 0 ? total.toLocaleString(language === "ar" ? "ar-JO" : "en-US") : "—"}
                </strong>
                <span>{t("Total Bookings", "إجمالي الحجوزات")}</span>
              </div>
            </div>

            <div className="booking-status-legend">
              {statuses.map((item) => (
                <div
                  className="status-legend-item"
                  key={item.status}
                >
                  <span
                    className="status-legend-dot"
                    style={{ backgroundColor: item.color }}
                  />

                  <span className="status-legend-label">
                    {item.label}
                  </span>

                  <span className="status-legend-value">
                    {item.count} (
                    {(total > 0 ? item.count / total * 100 : 0).toFixed(1)}%)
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
              <CalendarDays size={18} />
              {t("Recent Bookings", "أحدث الحجوزات")}
            </h3>

            <p>{t("Latest booking records on the platform", "أحدث الحجوزات على المنصة")}</p>
          </div>

          <Link
            to="/admin/bookings"
            className="dashboard-view-all"
          >
            {t("View All Bookings", "عرض كل الحجوزات")}
            <ArrowRight size={16} />
          </Link>
        </div>

        <div className="table-responsive">
          <CompactDashboardTable primaryColumns={[1, 2, 4, 5, 6]} className="table dashboard-table align-middle">

            <thead>
              <tr>
                <th>{t("Booking ID", "رقم الحجز")}</th>
                <th>{t("Customer", "العميل")}</th>
                <th>{t("Business", "المنشأة")}</th>
                <th>{t("Service", "الخدمة")}</th>
                <th>{t("Amount", "المبلغ")}</th>
                <th>{t("Status", "الحالة")}</th>
                <th>{t("Date", "التاريخ")}</th>
              </tr>
            </thead>

            <tbody>
              {bookings.length === 0 ? (
                <tr>
                  <td colSpan={7}
                      className="text-center text-muted py-4">
                    {loading
                      ? t("Loading bookings...", "جارٍ تحميل الحجوزات...")
                      : error
                        ? t("Unable to load bookings.", "تعذر تحميل الحجوزات.")
                        : t("No bookings found.", "لا توجد حجوزات.")}
                  </td>
                </tr>
              ) : (
                bookings.map((booking) => {
                  const status = getStatus(booking.status, ar);
                  const amount = Number(booking.amount);

                  return (
                    <tr key={booking.id ?? booking.booking_number}>

                      <td>{booking.booking_number ?? "—"}</td>

                      <td>
                        <div className="booking-customer">
                          <span className="booking-customer-avatar"
                                aria-hidden="true">
                            {getInitials(booking.customer)}
                          </span>

                          <span className="booking-customer-name">
                            {booking.customer || t("Unknown Customer", "عميل غير معروف")}
                          </span>
                        </div>
                      </td>

                      <td>{booking.business ?? "—"}</td>
                      <td>{booking.service ?? "—"}</td>

                      <td>
                        {booking.amount != null && Number.isFinite(amount)
                          ? `${amount.toFixed(3)} ${booking.currency ?? ""}`
                          : "—"}
                      </td>

                      <td>
                        <span className={`badge ${status.badge}`}>
                          {status.label}
                        </span>
                      </td>

                      <td>{booking.date ?? "—"}</td>

                    </tr>
                  );
                })
              )}
            </tbody>

          </CompactDashboardTable>
        </div>

      </section>

    </div>
  );
}
