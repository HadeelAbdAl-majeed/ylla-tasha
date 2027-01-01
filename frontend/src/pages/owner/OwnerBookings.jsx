import CompactDashboardTable from "../../components/management/CompactDashboardTable";
import { useEffect, useState } from "react";
import { useOwnerLanguage } from "../../hooks/useOwnerLanguage";
import { Link } from "react-router-dom";
import { ownerText, ownerName, scheduleDate } from "../../utils/ownerScheduleRules";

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
    fullName,
    badgeColor,
    validateDateRange,
    makeBookingParams,
    getBookingRelations,
    getBookingDetailSections
} from "../../utils/bookingRules";

function BookingBadge({ status, t }) {
    return (
        <span className={
            `management-badge ${badgeColor(status)}`
        }>
            {t(formatLabel(status))}
        </span>
    );
}

function BookingDetails({ bookingId, onClose, onChanged, t, ar }) {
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

    const relations = getBookingRelations(booking);
    const localizedValue = (label, value) => {
        const dates = {
            "Created At": booking?.created_at, "Starts At": relations.slot?.starts_at,
            "Ends At": relations.slot?.ends_at, "Expires At": booking?.expires_at,
            "Confirmed At": booking?.confirmed_at, "Checked In At": booking?.checked_in_at,
            "Completed At": booking?.completed_at, "Cancelled At": booking?.cancelled_at,
        };
        if (Object.hasOwn(dates, label)) return scheduleDate(dates[label], ar);
        if (label === "Business") return ownerName(relations.business, ar);
        if (label === "Service") return ownerName(relations.service, ar);
        if (label === "Offer") return (ar ? booking?.offer?.title_ar || booking?.offer?.title_en : booking?.offer?.title_en || booking?.offer?.title_ar) || t("No Offer");
        if (["Payment Type", "Service Type", "Pricing Unit"].includes(label)) return t(value);
        if (label === "Customer" && value === "Unavailable Customer") return t(value);
        return value;
    };
    const sections = booking
        ? getBookingDetailSections(booking)
        : [];

    return (
        <ManagementModal
            title={t("Booking Details")}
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
                                    {t("Loading booking details...")}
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
                                    {t("Retry")}
                                </button>
                            </div>
                        ) : sections.map(section => (
                            <section
                                className="booking-details-section"
                                key={section.title}
                            >
                                <h6>{t(section.title)}</h6>

                                {section.fields.map(
                                    ([label, value, type]) => {
                                        const shown = localizedValue(label, value);
                                        return (
                                        <div
                                            className="management-detail-row"
                                            key={label}
                                        >
                                            <strong>{t(label)}</strong>

                                            {type === "status" ? (
                                                <BookingBadge status={value} t={t} />
                                            ) : (
                                                <span style={{
                                                    overflowWrap: "anywhere",
                                                    whiteSpace: "pre-wrap"
                                                }}>
                                                    {shown == null || shown === "" ? "—" : String(shown)}
                                                </span>
                                            )}
                                        </div>
                                        );
                                    }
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
                                    setNotice(t("Booking updated successfully."));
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
                            {t("Close")}
                        </button>
                    </div>
                </>
            )}
        </ManagementModal>
    );
}

export default function OwnerBookings() {
    const { ar } = useOwnerLanguage();
    const t = value => ownerText(ar, value);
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
        tableMessage = t(dateError);
    } else if (loading) {
        tableMessage = t("Loading bookings...");
    } else if (error) {
        tableMessage = t("Unable to load bookings.");
    } else if (!bookings.length) {
        tableMessage = t("No bookings found.");
    }

    return (
        <div
            id="bookingsManagement"
            className="management-page" dir={ar ? "rtl" : "ltr"}
        >
            <div className="management-header">
                <div>
                    <h1>{t("Bookings Management")}</h1>

                    <p>
                        {t("Monitor and manage reservations for your businesses.")}
                    </p>
                </div>
                <Link to="/owner/availability" className="management-secondary-btn">{t("Manage availability")}</Link>
            </div>

            <p className="small text-muted mb-2">{t("All business bookings (before filters)")}</p>
            <div className="dashboard-statistics">
                {cards.map(
                    ([label, key, Icon, color, description]) => (
                        <DashboardStatCard
                            key={key}
                            label={t(label)}
                            value={loading || error || dateError ? null : statistics[key]}
                            icon={Icon}
                            color={color}
                            description={t(description)}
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
                                insetInlineStart: 12,
                                top: "50%",
                                transform: "translateY(-50%)",
                                color: "#718078",
                                pointerEvents: "none"
                            }}
                        />

                        <input
                            type="search"
                            className="form-control"
                            placeholder={t("Search bookings...")}
                            aria-label={t("Search bookings")}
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
                        aria-label={t("Booking status")}
                        value={filters.status}
                        onChange={event =>
                            changeFilter(
                                "status",
                                event.target.value
                            )
                        }
                    >
                        <option value="">{t("All Statuses")}</option>

                        {bookingStatuses.map(status => (
                            <option
                                key={status}
                                value={status}
                            >
                                {t(formatLabel(status))}
                            </option>
                        ))}
                    </select>

                    <select
                        className="form-select"
                        aria-label={t("Payment type")}
                        value={filters.payment_type}
                        onChange={event =>
                            changeFilter(
                                "payment_type",
                                event.target.value
                            )
                        }
                    >
                        <option value="">
                            {t("All Payment Types")}
                        </option>

                        {bookingPaymentTypes.map(type => (
                            <option key={type} value={type}>
                                {t(formatLabel(type))}
                            </option>
                        ))}
                    </select>

                    <div className="booking-date-filter">
                        <label htmlFor="bookingDateFrom">
                            {t("Created From")}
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
                            {t("Created To")}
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
                        {t("Reset")}
                    </button>
                </div>

                <p className="small text-muted px-3">{t("Date filters use booking creation dates; scheduled times are shown in Jordan time.")}</p>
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
                            {t("Retry")}
                        </button>
                    </div>
                )}

                <div className="table-responsive">
                    <CompactDashboardTable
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
                                        {t(label)}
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
                                                {booking.user ? fullName(booking.user) : t("Unavailable Customer")}
                                            </div>

                                            <small className="text-muted">
                                                {booking.user?.email || "—"}
                                            </small>
                                        </td>

                                        <td>
                                            {ownerName(business, ar)}
                                        </td>

                                        <td>
                                            {ownerName(service, ar)}
                                        </td>

                                        <td>
                                            {scheduleDate(slot?.starts_at, ar)}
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
                                            {t(formatLabel(booking.payment_type))}
                                        </td>

                                        <td>
                                            <BookingBadge
                                                status={booking.status}
                                                t={t}
                                            />
                                        </td>

                                        <td>
                                            <button
                                                type="button"
                                                className="management-action-btn"
                                                title={t("View Booking")}
                                                aria-label={
                                                    `${t("View Booking")} ${booking.booking_number}`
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
                    </CompactDashboardTable>
                </div>

                <div className="management-pagination">
                    <span aria-live="polite">
                        {dateError
                            ? t("Invalid date range")
                            : loading
                                ? t("Loading...")
                                : error
                                    ? t("Unable to load")
                                    : ar
                                        ? `عرض ${pagination?.from ?? 0}–${pagination?.to ?? 0} من ${pagination?.total ?? 0} حجز`
                                        : `Showing ${pagination?.from ?? 0}–${pagination?.to ?? 0} of ${pagination?.total ?? 0} bookings`}
                    </span>

                    <div className="d-flex align-items-center gap-2">
                        <button
                            type="button"
                            className="management-action-btn"
                            aria-label={t("Previous page")}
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
                            aria-label={t("Next page")}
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
                    ar={ar}
                    t={t}
                    bookingId={selectedId}
                    onClose={() => setSelectedId(null)}
                    onChanged={retry}
                />
            )}
        </div>
    );
}
