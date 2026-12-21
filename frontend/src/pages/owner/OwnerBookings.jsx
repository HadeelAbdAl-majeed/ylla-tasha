import { useEffect, useState } from "react";

import {
    CalendarDays,
    CalendarCheck,
    CircleCheck,
    Clock,
    Search,
    RotateCcw,
    Eye,
    ChevronLeft,
    ChevronRight
} from "lucide-react";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";

import {
    getBookings,
    getBooking
} from "../../services/ownerBookingService";

import { getApiError } from "../../utils/management";
import OwnerBookingActions from "../../components/management/OwnerBookingActions";

import {
    emptyBookingFilters,
    bookingStatuses,
    bookingPaymentTypes,
    formatLabel,
    formatMoney,
    formatDate,
    fullName,
    badgeColor,
    validateDateRange,
    makeBookingParams,
    getBookingRelations,
    getBookingDetailSections
} from "../../utils/bookingRules";

function BookingBadge({ status }) {
    return (
        <span className={
            `management-badge ${badgeColor(status)}`
        }>
            {formatLabel(status)}
        </span>
    );
}

function BookingDetails({ bookingId, onClose, onChanged }) {
    const [actionBusy, setActionBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const [booking, setBooking] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [version, setVersion] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        async function load() {
            try {
                const response = await getBooking(
                    bookingId,
                    controller.signal
                );

                if (controller.signal.aborted) return;

                setBooking(response);
                setError("");
            } catch (requestError) {
                if (controller.signal.aborted) return;

                setError(getApiError(requestError));
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        load();

        return () => controller.abort();
    }, [bookingId, version]);

    function retry() {
        setLoading(true);
        setError("");
        setVersion(previous => previous + 1);
    }

    const sections = booking
        ? getBookingDetailSections(booking)
        : [];

    return (
        <ManagementModal
            title="Booking Details"
            busy={actionBusy}
            onClose={onClose}
            large
        >
            {close => (
                <>
                    <div className="modal-body">
                        {notice && (
                            <div className="alert alert-success" role="status">
                                {notice}
                            </div>
                        )}
                        {loading ? (
                            <div
                                className="text-center py-4"
                                role="status"
                            >
                                <div
                                    className="spinner-border text-success"
                                    aria-hidden="true"
                                />

                                <p className="mt-3">
                                    Loading booking details...
                                </p>
                            </div>
                        ) : error ? (
                            <div
                                className="alert alert-danger"
                                role="alert"
                            >
                                <p>{error}</p>

                                <button
                                    type="button"
                                    className="management-secondary-btn"
                                    onClick={retry}
                                >
                                    Retry
                                </button>
                            </div>
                        ) : sections.map(section => (
                            <section
                                className="booking-details-section"
                                key={section.title}
                            >
                                <h6>{section.title}</h6>

                                {section.fields.map(
                                    ([label, value, type]) => (
                                        <div
                                            className="management-detail-row"
                                            key={label}
                                        >
                                            <strong>{label}</strong>

                                            {type === "status" ? (
                                                <BookingBadge status={value} />
                                            ) : (
                                                <span style={{
                                                    overflowWrap: "anywhere",
                                                    whiteSpace: "pre-wrap"
                                                }}>
                                                    {value == null || value === ""
                                                        ? "—"
                                                        : String(value)}
                                                </span>
                                            )}
                                        </div>
                                    )
                                )}
                            </section>
                        ))}
                    </div>

                    {!loading && !error && booking && (
                        <div className="px-3 pb-3">
                            <OwnerBookingActions
                                booking={booking}
                                onBusyChange={setActionBusy}
                                onChanged={() => {
                                    setNotice("Booking updated successfully.");
                                    retry();
                                    onChanged();
                                }}
                            />
                        </div>
                    )}



                    <div className="modal-footer">
                        <button
                            type="button"
                            className="management-secondary-btn"
                            onClick={close}
                        >
                            Close
                        </button>
                    </div>
                </>
            )}
        </ManagementModal>
    );
}

export default function OwnerBookings() {
    const [filters, setFilters] = useState(
        emptyBookingFilters
    );

    const [page, setPage] = useState(1);
    const [version, setVersion] = useState(0);
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedId, setSelectedId] = useState(null);
    const [delay, setDelay] = useState(0);

    const dateError = validateDateRange(
        filters.date_from,
        filters.date_to
    );

    useEffect(() => {
        if (dateError) return;

        const controller = new AbortController();

        async function load() {
            try {
                const response = await getBookings(
                    makeBookingParams(filters, page),
                    controller.signal
                );

                if (controller.signal.aborted) return;

                const lastPage = Math.max(
                    1,
                    response.data.last_page
                );

                if (page > lastPage) {
                    setPage(lastPage);
                    return;
                }

                setResult(response);
                setError("");
                setLoading(false);
            } catch (requestError) {
                if (controller.signal.aborted) return;

                setError(getApiError(requestError));
                setLoading(false);
            }
        }

        const timer = setTimeout(load, delay);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [filters, page, version, dateError, delay]);

    function changeFilter(name, value) {
        const nextFilters = {
            ...filters,
            [name]: value
        };

        setFilters(nextFilters);
        setPage(1);
        setError("");

        setLoading(!validateDateRange(
            nextFilters.date_from,
            nextFilters.date_to
        ));

        setDelay(name === "search" ? 350 : 0);
    }

    function reset() {
        setFilters({ ...emptyBookingFilters });
        setPage(1);
        setDelay(0);
        setLoading(true);
        setError("");
        setVersion(previous => previous + 1);
    }

    function retry() {
        setLoading(true);
        setError("");
        setDelay(0);
        setVersion(previous => previous + 1);
    }

    function changePage(nextPage) {
        setLoading(true);
        setError("");
        setDelay(0);
        setPage(nextPage);
    }

    const statistics = result?.statistics ?? {};
    const pagination = result?.data;
    const bookings = pagination?.data ?? [];

    const blocked =
        loading ||
        Boolean(error) ||
        Boolean(dateError);

    const cards = [
        [
            "Total Bookings",
            "total",
            CalendarDays,
            "green",
            "All booking records"
        ],
        [
            "Confirmed",
            "confirmed",
            CalendarCheck,
            "gold",
            "Confirmed reservations"
        ],
        [
            "Completed",
            "completed",
            CircleCheck,
            "green",
            "Completed reservations"
        ],
        [
            "Pending Payment",
            "pending_payment",
            Clock,
            "gold",
            "Awaiting payment"
        ]
    ];

    let tableMessage = "";

    if (dateError) {
        tableMessage = dateError;
    } else if (loading) {
        tableMessage = "Loading bookings...";
    } else if (error) {
        tableMessage = "Unable to load bookings.";
    } else if (!bookings.length) {
        tableMessage = "No bookings found.";
    }

    return (
        <div
            id="bookingsManagement"
            className="management-page"
        >
            <div className="management-header">
                <div>
                    <h1>Bookings Management</h1>

                    <p>
                        Monitor and manage reservations for your businesses.
                    </p>
                </div>
            </div>

            <div className="dashboard-statistics">
                {cards.map(
                    ([label, key, Icon, color, description]) => (
                        <DashboardStatCard
                            key={key}
                            label={label}
                            value={statistics[key]}
                            icon={Icon}
                            color={color}
                            description={description}
                        />
                    )
                )}
            </div>

            <div className="management-card">
                <div className="management-filters">
                    <div className="management-search">
                        <Search
                            size={17}
                            aria-hidden="true"
                            style={{
                                position: "absolute",
                                left: 12,
                                top: "50%",
                                transform: "translateY(-50%)",
                                color: "#718078",
                                pointerEvents: "none"
                            }}
                        />

                        <input
                            type="search"
                            className="form-control"
                            placeholder="Search bookings..."
                            aria-label="Search bookings"
                            maxLength={200}
                            value={filters.search}
                            onChange={event =>
                                changeFilter(
                                    "search",
                                    event.target.value
                                )
                            }
                        />
                    </div>

                    <select
                        className="form-select"
                        aria-label="Booking status"
                        value={filters.status}
                        onChange={event =>
                            changeFilter(
                                "status",
                                event.target.value
                            )
                        }
                    >
                        <option value="">All Statuses</option>

                        {bookingStatuses.map(status => (
                            <option
                                key={status}
                                value={status}
                            >
                                {formatLabel(status)}
                            </option>
                        ))}
                    </select>

                    <select
                        className="form-select"
                        aria-label="Payment type"
                        value={filters.payment_type}
                        onChange={event =>
                            changeFilter(
                                "payment_type",
                                event.target.value
                            )
                        }
                    >
                        <option value="">
                            All Payment Types
                        </option>

                        {bookingPaymentTypes.map(type => (
                            <option key={type} value={type}>
                                {formatLabel(type)}
                            </option>
                        ))}
                    </select>

                    <div className="booking-date-filter">
                        <label htmlFor="bookingDateFrom">
                            Created From
                        </label>

                        <input
                            id="bookingDateFrom"
                            type="date"
                            className="form-control"
                            value={filters.date_from}
                            max={filters.date_to || undefined}
                            aria-invalid={Boolean(dateError)}
                            onChange={event =>
                                changeFilter(
                                    "date_from",
                                    event.target.value
                                )
                            }
                        />
                    </div>

                    <div className="booking-date-filter">
                        <label htmlFor="bookingDateTo">
                            Created To
                        </label>

                        <input
                            id="bookingDateTo"
                            type="date"
                            className="form-control"
                            value={filters.date_to}
                            min={filters.date_from || undefined}
                            aria-invalid={Boolean(dateError)}
                            onChange={event =>
                                changeFilter(
                                    "date_to",
                                    event.target.value
                                )
                            }
                        />
                    </div>

                    <button
                        type="button"
                        className="management-secondary-btn"
                        onClick={reset}
                    >
                        <RotateCcw size={16} />
                        Reset
                    </button>
                </div>

                {error && !dateError && (
                    <div
                        className="alert alert-danger"
                        role="alert"
                    >
                        {error}

                        <button
                            type="button"
                            className="management-secondary-btn ms-3"
                            onClick={retry}
                        >
                            Retry
                        </button>
                    </div>
                )}

                <div className="table-responsive">
                    <table
                        className="table management-table"
                        aria-busy={loading}
                    >
                        <thead>
                            <tr>
                                {[
                                    "Booking Number",
                                    "Customer",
                                    "Business",
                                    "Service",
                                    "Scheduled At",
                                    "Quantity",
                                    "Total Amount",
                                    "Payment Type",
                                    "Status",
                                    "Actions"
                                ].map(label => (
                                    <th key={label} scope="col">
                                        {label}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {tableMessage ? (
                                <tr>
                                    <td
                                        colSpan={10}
                                        className="text-center py-4"
                                    >
                                        {tableMessage}
                                    </td>
                                </tr>
                            ) : bookings.map(booking => {
                                const {
                                    slot,
                                    service,
                                    business
                                } = getBookingRelations(booking);

                                return (
                                    <tr key={booking.id}>
                                        <td className="fw-semibold">
                                            {booking.booking_number}
                                        </td>

                                        <td>
                                            <div className="fw-semibold">
                                                {fullName(booking.user)}
                                            </div>

                                            <small className="text-muted">
                                                {booking.user?.email || "—"}
                                            </small>
                                        </td>

                                        <td>
                                            {business?.name_en || "—"}
                                        </td>

                                        <td>
                                            {service?.name_en || "—"}
                                        </td>

                                        <td>
                                            {formatDate(slot?.starts_at)}
                                        </td>

                                        <td>
                                            {booking.quantity ?? "—"}
                                        </td>

                                        <td>
                                            {formatMoney(
                                                booking.total_amount,
                                                booking.currency
                                            )}
                                        </td>

                                        <td>
                                            {formatLabel(
                                                booking.payment_type
                                            )}
                                        </td>

                                        <td>
                                            <BookingBadge
                                                status={booking.status}
                                            />
                                        </td>

                                        <td>
                                            <button
                                                type="button"
                                                className="management-action-btn"
                                                title="View Booking"
                                                aria-label={
                                                    `View booking ${booking.booking_number}`
                                                }
                                                onClick={() =>
                                                    setSelectedId(booking.id)
                                                }
                                            >
                                                <Eye size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                <div className="management-pagination">
                    <span aria-live="polite">
                        {dateError
                            ? "Invalid date range"
                            : loading
                                ? "Loading..."
                                : error
                                    ? "Unable to load"
                                    : `Showing ${pagination?.from ?? 0}–${pagination?.to ?? 0} of ${pagination?.total ?? 0} bookings`}
                    </span>

                    <div className="d-flex align-items-center gap-2">
                        <button
                            type="button"
                            className="management-action-btn"
                            aria-label="Previous page"
                            disabled={blocked || page <= 1}
                            onClick={() => changePage(page - 1)}
                        >
                            <ChevronLeft size={17} />
                        </button>

                        <span className="management-current-page">
                            {page}
                        </span>

                        <button
                            type="button"
                            className="management-action-btn"
                            aria-label="Next page"
                            disabled={
                                blocked ||
                                page >= (pagination?.last_page ?? 1)
                            }
                            onClick={() => changePage(page + 1)}
                        >
                            <ChevronRight size={17} />
                        </button>
                    </div>
                </div>
            </div>

            {selectedId !== null && (
                <BookingDetails
                    key={selectedId}
                    bookingId={selectedId}
                    onClose={() => setSelectedId(null)}
                    onChanged={retry}
                />
            )}
        </div>
    );
}