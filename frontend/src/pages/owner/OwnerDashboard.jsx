import CompactDashboardTable from "../../components/management/CompactDashboardTable";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useOwnerLanguage } from "../../hooks/useOwnerLanguage";

import {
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

import { Doughnut } from "react-chartjs-2";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import { getOwnerDashboard } from "../../services/ownerDashboardService";
import { normalizeOwnerDashboard } from "../../utils/ownerDashboardRules";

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

function getStatus(status) {
  return statusConfig[status] ?? {
    label: String(status ?? "unknown")
      .replaceAll("_", " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase()),
    color: "#ADB5BD",
    badge: "text-bg-secondary",
  };
}




export default function OwnerDashboard() {
  const { ar } = useOwnerLanguage();
  const t = (en, arabic) => ar ? arabic : en;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestVersion, setRequestVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDashboard() {
      try {
        const result = normalizeOwnerDashboard(await getOwnerDashboard(controller.signal));

        if (!controller.signal.aborted) {
          setData(result);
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

  const bookings = data?.recent_bookings ?? [];

  const statuses = Object.entries(data?.booking_status ?? {}).map(
    ([status, count]) => ({
      status,
      count: Number(count),
      ...getStatus(status),
    })
  );

  const total = statuses.reduce(
    (sum, item) => sum + item.count,
    0
  );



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
    <div className="dashboard-page" dir={ar ? "rtl" : "ltr"} lang={ar ? "ar" : "en"}>

      <header className="dashboard-header">
        <div className="dashboard-header-content">
          <span className="dashboard-welcome">
            {t("YLLA-TASHA OWNER PORTAL", "يلا طشة | بوابة المالك")}
          </span>

          <h1>{t("Dashboard Overview", "نظرة عامة")}</h1>

          <p>
            {t("Monitor your businesses, experiences and booking operations.", "تابع منشآتك وتجاربك وحجوزاتك.")}
          </p>
        </div>
      </header>

      {loading && (
        <div className="dashboard-loading" role="status">
          <div className="spinner-border spinner-border-sm"
               aria-hidden="true" />
          <span>{t("Loading dashboard data...", "جارٍ تحميل لوحة التحكم...")}</span>
        </div>
      )}

      {error && (
        <div className="alert alert-danger" role="alert">
          {t(error, "تعذر تحميل لوحة التحكم. حاول مجدداً.")}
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
          label={t("Active Businesses", "المنشآت النشطة")}
          value={statistics.active_businesses}
          icon={CircleCheck}
          color="green"
          description={t("Active owned businesses", "منشآتك النشطة")}
        />

        <DashboardStatCard
          label={t("Total Businesses", "إجمالي المنشآت")}
          value={statistics.total_businesses}
          icon={Building2}
          color="gold"
          description={t("Your businesses", "منشآتك")}
        />

        <DashboardStatCard
          label={t("Total Services", "إجمالي الخدمات")}
          value={statistics.total_services}
          icon={BriefcaseBusiness}
          color="green"
          description={t("Your business services", "خدمات منشآتك")}
        />

        <DashboardStatCard
          label={t("Total Bookings", "إجمالي الحجوزات")}
          value={statistics.total_bookings}
          icon={CalendarDays}
          color="gold"
          description={t("Your booking records", "سجلات حجوزاتك")}
        />

      </div>

      <div className="dashboard-charts">

        <section className="dashboard-card">
          <div className="dashboard-card-header">
            <div>
              <h3>
                <ChartNoAxesColumnIncreasing size={18} />
                {t("Booking Activity", "نشاط الحجوزات")}
              </h3>
              <p>{t("Daily booking activity", "نشاط الحجوزات اليومي")}</p>
            </div>

            <span className="dashboard-period">
              <CalendarDays size={14} />
              {t("Last 30 Days", "آخر 30 يوماً")}
            </span>
          </div>

          <div className="dashboard-chart-container">
            {loading || error || !data?.booking_activity?.length ? (
              <div className="d-flex align-items-center justify-content-center h-100 text-muted">
                {loading ? t("Loading...", "جارٍ التحميل...") : error ? t("Unable to load data.", "تعذر تحميل البيانات.") : t("Daily booking activity is not available.", "بيانات النشاط اليومي غير متاحة.")}
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "end", gap: 3, height: "100%", minHeight: 120 }} role="img" aria-label={t("Daily booking counts for the last 30 days", "عدد الحجوزات اليومية لآخر 30 يوماً")}>
                {data.booking_activity.map(({ date, count }) => (
                  <div key={date} title={`${date}: ${count}`} style={{ flex: 1, minWidth: 0, height: `${Math.max(1, Number(count) / Math.max(1, ...data.booking_activity.map(day => Number(day.count))) * 100)}%`, background: count ? "#176B3A" : "#E8EEE9", borderRadius: 3 }} />
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="dashboard-card">
          <div className="dashboard-card-header">
            <div>
              <h3>
                <CircleCheck size={18} />
                {t("Booking Status", "حالة الحجوزات")}
              </h3>
              <p>{t("Distribution by booking status", "توزيع الحجوزات حسب الحالة")}</p>
            </div>
          </div>

          <div className="booking-status-layout">

            <div className="booking-doughnut">
              {data && (
                <Doughnut
                  data={statusData}
                  options={statusOptions}
                  role="img"
                  aria-label={t("Booking status distribution chart", "مخطط توزيع حالات الحجوزات")}
                />
              )}

              <div className="doughnut-center">
                <strong>
                  {data ? total.toLocaleString("en-US") : "—"}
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

            <p>{t("Latest booking records for your businesses", "أحدث سجلات حجوزات منشآتك")}</p>
          </div>

          <Link className="dashboard-view-all" to="/owner/bookings">
            {t("View All Bookings", "عرض كل الحجوزات")}
            <ArrowRight size={16} />
          </Link>
        </div>

        <div className="table-responsive">
          <CompactDashboardTable primaryColumns={[2, 3, 4, 5, 6]} className="table dashboard-table align-middle">

            <thead>
              <tr>
                <th>{t("Booking ID", "رقم الحجز")}</th>
                <th>{t("Quantity", "العدد")}</th>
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
                  const status = getStatus(booking.status);
                  const amount = Number(booking.amount);

                  return (
                    <tr key={booking.id ?? booking.booking_number}>

                      <td>{booking.booking_number ?? "—"}</td>

                      <td>{booking.quantity ?? "—"}</td>

                      <td>{booking.business ?? "—"}</td>
                      <td>{booking.service ?? "—"}</td>

                      <td>
                        {booking.amount != null && Number.isFinite(amount)
                          ? `JOD ${amount.toFixed(3)}`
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
