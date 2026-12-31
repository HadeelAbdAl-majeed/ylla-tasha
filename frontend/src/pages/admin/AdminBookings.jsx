import { useEffect, useState } from "react";

import {
    CalendarDays,
    CalendarCheck,
    CircleCheck,
    Clock,
    Search,
    RotateCcw,
    Eye
} from "lucide-react";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";
import ManagementPagination from "../../components/management/ManagementPagination";
import useAdminCatalogLanguage from "../../hooks/useAdminCatalogLanguage";
import { catalogName, catalogPageSizes, catalogPageSize } from "../../utils/adminCatalogRules.mjs";
import { bookingText } from "../../utils/adminBookingPresentation.mjs";

import {
    getBookings,
    getBooking
} from "../../services/adminBookingService";

import { getApiError } from "../../utils/management";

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

function BookingBadge({ status, language }) {
    const t = text => bookingText(language, text);
    return (
        <span className={
            `management-badge ${badgeColor(status)}`
        }>
            {t(formatLabel(status))}
        </span>
    );
}

function BookingDetails({ bookingId, onClose, language }) {
    const t = text => bookingText(language, text);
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
        ? getBookingDetailSections(booking, language)
        : [];

    return (
        <ManagementModal
            language={language}
            title={t("Booking Details")}
            onClose={onClose}
            large
        >
            {close => (
                <>
                    <div className="modal-body">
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
                                <p>{t(error)}</p>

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
                                    ([label, value, type]) => (
                                        <div
                                            className="management-detail-row"
                                            key={t(label)}
                                        >
                                            <strong>{t(label)}</strong>

                                            {type === "status" ? (
                                                <BookingBadge language={language} status={value} />
                                            ) : (
                                                <span style={{
                                                    overflowWrap: "anywhere",
                                                    whiteSpace: "pre-wrap"
                                                }}>
                                                    {value == null || value === ""
                                                        ? "—"
                                                        : ["Payment Type", "Service Type", "Pricing Unit"].includes(label) || (label === "Customer" && !booking?.user) || (label === "Offer" && !booking?.offer)
                                                            ? t(String(value)) : String(value)}
                                                </span>
                                            )}
                                        </div>
                                    )
                                )}
                            </section>
                        ))}
                    </div>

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

export default function AdminBookings() {
    const { language, toggleLanguage } = useAdminCatalogLanguage();
    const t = text => bookingText(language, text);
    const [filters, setFilters] = useState(
        emptyBookingFilters
    );

    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [dateBasis, setDateBasis] = useState("created");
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
                    { ...makeBookingParams(filters, page), per_page: perPage, date_basis: dateBasis },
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
    }, [filters, page, perPage, dateBasis, version, dateError, delay]);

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
        setDateBasis("created");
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
            t("Total Bookings"),
            "total",
            CalendarDays,
            "green",
            t("All booking records")
        ],
        [
            t("Confirmed"),
            "confirmed",
            CalendarCheck,
            "gold",
            t("Confirmed reservations")
        ],
        [
            t("Completed"),
            "completed",
            CircleCheck,
            "green",
            t("Completed reservations")
        ],
        [
            t("Pending Payment"),
            "pending_payment",
            Clock,
            "gold",
            t("Awaiting payment")
        ]
    ];

    let tableMessage = "";

    if (dateError) {
        tableMessage = dateError;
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
            className="management-page"
            lang={language}
            dir={language === "ar" ? "rtl" : "ltr"}
        >
            <div className="management-header">
                <div>
                    <h1>{t("Bookings Management")}</h1>

                    <p>
                        {t("Monitor and manage platform reservations.")}
                    </p>
                </div>
                <button type="button" className="management-secondary-btn" onClick={toggleLanguage}>{language === "ar" ? "English" : "العربية"}</button>
            </div>

            <div className="dashboard-statistics">
                {cards.map(
                    ([label, key, Icon, color, description]) => (
                        <DashboardStatCard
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

            <div className="management-card">
                <div className="management-filters">
                    <select className="form-select" aria-label={t("Records per page")} value={perPage} onChange={event => { setPerPage(catalogPageSize(event.target.value)); setPage(1); setLoading(!dateError); setError(""); setVersion(v => v+1); }}>
                        {catalogPageSizes.map(size => <option key={size} value={size}>{size}</option>)}
                    </select>
                    <select className="form-select" aria-label={t("Date filter basis")} value={dateBasis} onChange={event => { setDateBasis(event.target.value); setPage(1); setLoading(!dateError); setError(""); }}>
                        <option value="created">{t("Created date")}</option>
                        <option value="scheduled">{t("Scheduled date")}</option>
                    </select>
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
                            {t("From (Jordan time)")}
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
                            {t("To (Jordan time)")}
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

                {error && !dateError && (
                    <div
                        className="alert alert-danger"
                        role="alert"
                    >
                        {t(error)}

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
                    <table
                        className="table management-table"
                        aria-busy={loading}
                    >
                        <thead>
                            <tr>
                                {[
                                    t("Booking Number"),
                                    t("Customer"),
                                    t("Business"),
                                    t("Service"),
                                    t("Scheduled At"),
                                    t("Quantity"),
                                    t("Total Amount"),
                                    t("Payment Type"),
                                    t("Status"),
                                    t("Actions")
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
                                        {t(tableMessage)}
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
                                                {t(fullName(booking.user))}
                                            </div>

                                            <small className="text-muted">
                                                {booking.user?.email || "—"}
                                            </small>
                                        </td>

                                        <td>
                                            {catalogName(business, language) || "—"}
                                        </td>

                                        <td>
                                            {catalogName(service, language) || "—"}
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
                                            {t(formatLabel(
                                                booking.payment_type
                                            ))}
                                        </td>

                                        <td>
                                            <BookingBadge
                                                language={language}
                                                status={booking.status}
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
                    </table>
                </div>

                <ManagementPagination pagination={pagination} loading={blocked} onChange={changePage} language={language} entity="bookings" />
            </div>

            {selectedId !== null && (
                <BookingDetails
                    language={language}
                    key={selectedId}
                    bookingId={selectedId}
                    onClose={() => setSelectedId(null)}
                />
            )}
        </div>
    );
}
