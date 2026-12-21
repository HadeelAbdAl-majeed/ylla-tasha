import { useEffect, useState } from "react";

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
            YLLA-TASHA OWNER PORTAL
          </span>

          <h1>Dashboard Overview</h1>

          <p>
            Monitor your businesses and manage your tourism business operations.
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
          label="Active Businesses"
          value={statistics.active_businesses}
          icon={CircleCheck}
          color="green"
          description="Active owned businesses"
        />

        <DashboardStatCard
          label="Total Businesses"
          value={statistics.total_businesses}
          icon={Building2}
          color="gold"
          description="Your businesses"
        />

        <DashboardStatCard
          label="Total Services"
          value={statistics.total_services}
          icon={BriefcaseBusiness}
          color="green"
          description="Your business services"
        />

        <DashboardStatCard
          label="Total Bookings"
          value={statistics.total_bookings}
          icon={CalendarDays}
          color="gold"
          description="Your booking records"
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
            <div className="d-flex align-items-center justify-content-center h-100 text-muted">
                {loading
                    ? "Loading..."
                    : error
                        ? "Unable to load data."
                        : "Daily booking activity is not available."}
            </div>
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

            <p>Latest booking records for your businesses</p>
          </div>

          <span className="dashboard-view-all text-muted" aria-disabled="true">
            View All Bookings
            <ArrowRight size={16} />
          </span>
        </div>

        <div className="table-responsive">
          <table className="table dashboard-table align-middle">

            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Quantity</th>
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
                    <tr key={booking.id ?? booking.booking_number}>

                      <td>{booking.booking_number ?? "—"}</td>

                      <td>{booking.quantity ?? "—"}</td>

                      <td>{booking.business ?? "—"}</td>
                      <td>{booking.service ?? "—"}</td>

                      <td>
                        {booking.amount != null && Number.isFinite(amount)
                          ? `${amount.toFixed(3)}`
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
