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

function getInitials(name) {
  return name?.trim()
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
  const activity = data?.booking_activity ?? [];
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

  const activityData = {
    labels: activity.map((item) => item.label),

    datasets: [{
      label: "Bookings",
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
      : ["No Bookings"],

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
    <div className="dashboard-page">

      <header className="dashboard-header">
        <div className="dashboard-header-content">
          <span className="dashboard-welcome">
            YLLA-TASHA ADMIN PORTAL
          </span>

          <h1>Dashboard Overview</h1>

          <p>
            Monitor your platform and manage your
            tourism business operations.
          </p>
        </div>
      </header>

      {loading && (
        <div className="dashboard-loading" role="status">
          <div className="spinner-border spinner-border-sm"
               aria-hidden="true" />
          <span>Loading dashboard data...</span>
        </div>
      )}

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
          <button
            type="button"
            className="btn btn-sm btn-outline-danger ms-3"
            onClick={retry}
          >
            Try Again
          </button>
        </div>
      )}

      <div className="dashboard-statistics">

        <DashboardStatCard
          label="Total Users"
          value={statistics.total_users}
          icon={Users}
          color="green"
          description="Registered users"
        />

        <DashboardStatCard
          label="Total Businesses"
          value={statistics.total_businesses}
          icon={Building2}
          color="gold"
          description="Registered businesses"
        />

        <DashboardStatCard
          label="Total Services"
          value={statistics.total_services}
          icon={BriefcaseBusiness}
          color="green"
          description="Platform services"
        />

        <DashboardStatCard
          label="Total Bookings"
          value={statistics.total_bookings}
          icon={CalendarDays}
          color="gold"
          description="All booking records"
        />

      </div>

      <div className="dashboard-charts">

        <section className="dashboard-card">
          <div className="dashboard-card-header">
            <div>
              <h3>
                <ChartNoAxesColumnIncreasing size={18} />
                Booking Activity
              </h3>
              <p>Daily booking activity</p>
            </div>

            <span className="dashboard-period">
              <CalendarDays size={14} />
              Last 30 Days
            </span>
          </div>

          <div className="dashboard-chart-container">
            {data && (
              <Line
                data={activityData}
                options={activityOptions}
                role="img"
                aria-label="Daily booking activity chart"
              />
            )}
          </div>
        </section>

        <section className="dashboard-card">
          <div className="dashboard-card-header">
            <div>
              <h3>
                <CircleCheck size={18} />
                Booking Status
              </h3>
              <p>Distribution by booking status</p>
            </div>
          </div>

          <div className="booking-status-layout">

            <div className="booking-doughnut">
              {data && (
                <Doughnut
                  data={statusData}
                  options={statusOptions}
                  role="img"
                  aria-label="Booking status distribution chart"
                />
              )}

              <div className="doughnut-center">
                <strong>
                  {data ? total.toLocaleString("en-US") : "—"}
                </strong>
                <span>Total Bookings</span>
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
              Recent Bookings
            </h3>

            <p>Latest booking records on the platform</p>
          </div>

          <Link
            to="/admin/bookings"
            className="dashboard-view-all"
          >
            View All Bookings
            <ArrowRight size={16} />
          </Link>
        </div>

        <div className="table-responsive">
          <table className="table dashboard-table align-middle">

            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Customer</th>
                <th>Business</th>
                <th>Service</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>

            <tbody>
              {bookings.length === 0 ? (
                <tr>
                  <td colSpan={7}
                      className="text-center text-muted py-4">
                    {loading
                      ? "Loading bookings..."
                      : error
                        ? "Unable to load bookings."
                        : "No bookings found."}
                  </td>
                </tr>
              ) : (
                bookings.map((booking) => {
                  const status = getStatus(booking.status);
                  const amount = Number(booking.amount);

                  return (
                    <tr key={booking.booking_number}>

                      <td>{booking.booking_number ?? "—"}</td>

                      <td>
                        <div className="booking-customer">
                          <span className="booking-customer-avatar"
                                aria-hidden="true">
                            {getInitials(booking.customer)}
                          </span>

                          <span className="booking-customer-name">
                            {booking.customer || "Unknown Customer"}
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

          </table>
        </div>

      </section>

    </div>
  );
}
