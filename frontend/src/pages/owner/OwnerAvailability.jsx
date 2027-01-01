import CompactDashboardTable from "../../components/management/CompactDashboardTable";
import { useEffect, useState } from "react";
import { useOwnerLanguage } from "../../hooks/useOwnerLanguage";
import { Link } from "react-router-dom";
import { ownerText, ownerName, jordanDay, weekStart, shiftDay, weekDays, slotsOnDay, dayLabel, scheduleDate } from "../../utils/ownerScheduleRules";

import {
    CalendarDays, CalendarCheck, CalendarX,
    Clock, Plus, Eye, Pencil, Trash2,
    RotateCcw, ChevronLeft, ChevronRight,
} from "lucide-react";

import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";

import { getApiError } from "../../utils/management";

import {
    getBusinesses, getServices, getSlots,
    createSlot, updateSlot, deleteSlot,
} from "../../services/ownerAvailabilityService";

import {
    slotStatuses, canManageSlots, canPublishSlot,
    makeSlotForm, validateSlot, makeSlotPayload,
    slotStatistics,
} from "../../utils/availabilityRules";

function formatLabel(value) {
    return value
        ? value.charAt(0).toUpperCase() + value.slice(1)
        : "-";
}

function notify(icon, text, t) {
    return Swal.fire({
        icon,
        title: icon === "success" ? t("Success") : t("Error"),
        text,
        confirmButtonColor: "#197653",
    });
}

function SlotBadge({ status, t }) {
    const color = {
        available: "success",
        blocked: "warning",
        closed: "neutral",
    }[status] ?? "neutral";

    return (
        <span className={`management-badge ${color}`}>
            {t(formatLabel(status))}
        </span>
    );
}

function SlotForm({
    slot, business, service, onClose, onSaved, ar, t,
}) {
    const [form, setForm] = useState(
        () => makeSlotForm(slot)
    );

    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    function change(event) {
        const { name, value } = event.target;

        setForm(previous => ({
            ...previous,
            [name]: value,
        }));
    }

    async function submit(event) {
        event.preventDefault();

        if (busy) return;

        const validation = validateSlot(
            form, business, service
        );

        setError(t(validation));

        if (validation) return;

        setBusy(true);

        try {
            const payload = makeSlotPayload(form);

            if (slot) {
                await updateSlot(
                    business.id,
                    service.id,
                    slot.id,
                    payload
                );
            } else {
                await createSlot(
                    business.id,
                    service.id,
                    payload
                );
            }

            onSaved();

            void notify(
                "success",
                t(slot
                    ? "Availability updated successfully."
                    : "Availability created successfully."), t
            );
        } catch (requestError) {
            setError(getApiError(requestError));
        } finally {
            setBusy(false);
        }
    }

    return (
        <ManagementModal
            title={t(slot ? "Edit Availability" : "Add Availability")}
            onClose={onClose}
            busy={busy}
            large
        >
            {close => (
                <form onSubmit={submit}>
                    <div className="modal-body">
                        {error && (
                            <div className="alert alert-danger" role="alert">
                                {error}
                            </div>
                        )}

                        <fieldset disabled={busy}>
                            <h6 className="fw-bold mb-3">
                                {t("Service Information")}
                            </h6>

                            <div className="row g-3">
                                <div className="col-md-6">
                                    <label className="form-label" htmlFor="slot-business">
                                        {t("Business")}
                                    </label>
                                    <input
                                        id="slot-business"
                                        className="form-control"
                                        value={ownerName(business, ar)}
                                        readOnly
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label className="form-label" htmlFor="slot-service">
                                        {t("Service")}
                                    </label>
                                    <input
                                        id="slot-service"
                                        className="form-control"
                                        value={ownerName(service, ar)}
                                        readOnly
                                    />
                                </div>
                            </div>

                            <hr className="my-4" />

                            <h6 className="fw-bold mb-3">
                                {t("Schedule & Capacity")}
                            </h6>

                            <p className="text-muted small">
                                {t("All times are in Jordan time (Asia/Amman).")}
                            </p>

                            <div className="row g-3">
                                {[
                                    ["starts_at", "Start Date & Time"],
                                    ["ends_at", "End Date & Time"],
                                ].map(([name, label]) => (
                                    <div className="col-md-6" key={name}>
                                        <label className="form-label" htmlFor={`slot-${name}`}>
                                            {t(label)} *
                                        </label>

                                        <input
                                            id={`slot-${name}`}
                                            name={name}
                                            type="datetime-local"
                                            className="form-control"
                                            value={form[name]}
                                            onChange={change}
                                            step="1"
                                            required
                                        />
                                    </div>
                                ))}

                                <div className="col-md-6">
                                    <label className="form-label" htmlFor="slot-capacity">
                                        {t("Capacity")} *
                                    </label>

                                    <input
                                        id="slot-capacity"
                                        name="capacity"
                                        type="number"
                                        className="form-control"
                                        min="1"
                                        max={service.capacity ?? 4294967295}
                                        step="1"
                                        value={form.capacity}
                                        onChange={change}
                                        required
                                    />

                                    {service.capacity != null && (
                                        <small className="text-muted">
                                            {t("Service limit:")} {service.capacity}
                                        </small>
                                    )}
                                </div>

                                <div className="col-md-6">
                                    <label className="form-label" htmlFor="slot-status">
                                        {t("Status")} *
                                    </label>

                                    <select
                                        id="slot-status"
                                        name="status"
                                        className="form-select"
                                        value={form.status}
                                        onChange={change}
                                        required
                                    >
                                        {slotStatuses.map(status => (
                                            <option
                                                key={status}
                                                value={status}
                                                disabled={
                                                    status === "available"
                                                    && !canPublishSlot(business, service)
                                                }
                                            >
                                                {t(formatLabel(status))}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <hr className="my-4" />

                            <h6 className="fw-bold mb-3">
                                {t("Pricing")}
                            </h6>

                            <div className="row g-3">
                                <div className="col-md-6">
                                    <label className="form-label" htmlFor="slot-base-price">
                                        {t("Service Price (JOD)")}
                                    </label>

                                    <input
                                        id="slot-base-price"
                                        className="form-control"
                                        value={service.price}
                                        readOnly
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label className="form-label" htmlFor="slot-override">
                                        {t("Price Override (JOD)")}
                                    </label>

                                    <input
                                        id="slot-override"
                                        name="price_override"
                                        type="number"
                                        min="0"
                                        max="999999999.999"
                                        step="0.001"
                                        className="form-control"
                                        placeholder={t("Use service price")}
                                        value={form.price_override}
                                        onChange={change}
                                    />
                                </div>
                            </div>
                        </fieldset>
                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            className="management-secondary-btn"
                            disabled={busy}
                            onClick={close}
                        >
                            {t("Cancel")}
                        </button>

                        <button
                            type="submit"
                            className="management-primary-btn"
                            disabled={busy}
                        >
                            {t(busy ? "Saving..." : "Save Availability")}
                        </button>
                    </div>
                </form>
            )}
        </ManagementModal>
    );
}

function SlotDetails({ slot, business, service, onClose, ar, t }) {
    const details = [
        ["ID", slot.id],
        ["Business", ownerName(business, ar)],
        ["Service", ownerName(service, ar)],
        ["Start Date", scheduleDate(slot.starts_at, ar)],
        ["End Date", scheduleDate(slot.ends_at, ar)],
        ["Capacity", slot.capacity],
        ["Price Override", slot.price_override ?? t("Service price")],
        ["Status", t(formatLabel(slot.status))],
        ["Created At", scheduleDate(slot.created_at, ar)],
        ["Updated At", scheduleDate(slot.updated_at, ar)],
    ];

    return (
        <ManagementModal
            title={t("Availability Details")}
            onClose={onClose}
            large
        >
            {close => (
                <>
                    <div className="modal-body">
                        {details.map(([label, value]) => (
                            <div
                                className="management-detail-row"
                                key={label}
                            >
                                <strong>{t(label)}</strong>
                                <span>{value ?? "-"}</span>
                            </div>
                        ))}
                    </div>

                    <div className="modal-footer">
                        <button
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

export default function OwnerAvailability() {
    const { ar } = useOwnerLanguage();
    const t = value => ownerText(ar, value);
    const [week, setWeek] = useState(() => weekStart(jordanDay()));
    const [selectedDay, setSelectedDay] = useState("");
    const [businesses, setBusinesses] = useState([]);
    const [services, setServices] = useState([]);
    const [slots, setSlots] = useState([]);

    const [businessId, setBusinessId] = useState("");
    const [serviceId, setServiceId] = useState("");
    const [status, setStatus] = useState("");

    const [page, setPage] = useState(1);
    const [version, setVersion] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [modal, setModal] = useState(null);
    const [busy, setBusy] = useState(false);

    function moveWeek(by) {
        setWeek(previous => shiftDay(previous, by));
        setSelectedDay("");
        setPage(1);
    }

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;

        async function load() {
            try {
                const businessRows = await getBusinesses(signal);
                if (signal.aborted) return;
                setBusinesses(businessRows);

                const validBusiness = businessRows.some(item => String(item.id) === businessId);
                const serviceRows = validBusiness ? await getServices(businessId, signal) : [];
                if (signal.aborted) return;
                setServices(serviceRows);

                const validService = serviceRows.some(item => String(item.id) === serviceId);
                const slotRows = validService ? await getSlots(businessId, serviceId, signal) : [];
                if (signal.aborted) return;
                setSlots(slotRows);
                if (businessId && !validBusiness) {
                    setBusinessId("");
                    setServiceId("");
                } else if (serviceId && !validService) {
                    setServiceId("");
                }
                setError("");
            } catch (requestError) {
                if (signal.aborted) return;
                setError(getApiError(requestError));
            } finally {
                if (!signal.aborted) setLoading(false);
            }
        }

        void load();
        return () => controller.abort();
    }, [businessId, serviceId, version]);

    const business = businesses.find(
        item => String(item.id) === businessId
    );

    const service = services.find(
        item => String(item.id) === serviceId
    );

    const statistics = slotStatistics(slots);

    const statusFiltered = slots.filter(
        slot => !status || slot.status === status
    );

    const filtered = slotsOnDay(statusFiltered, selectedDay);

    const lastPage = Math.max(
        1, Math.ceil(filtered.length / 10)
    );

    const currentPage = Math.min(page, lastPage);

    const offset = (currentPage - 1) * 10;
    const rows = filtered.slice(offset, offset + 10);

    const manageable = canManageSlots(business)
        && Boolean(service);

    function changeBusiness(value) {
        setBusinessId(value);
        setServiceId("");
        setServices([]);
        setSlots([]);
        setSelectedDay("");
        setStatus("");
        setPage(1);
        setError("");
        setLoading(true);
    }

    function changeService(value) {
        setServiceId(value);
        setSlots([]);
        setSelectedDay("");
        setPage(1);
        setError("");
        setLoading(true);
    }

    function refresh() {
        setLoading(true);
        setError("");
        setVersion(previous => previous + 1);
    }

    async function remove(slot) {
        if (busy || !manageable) return;

        setBusy(true);

        try {
            const confirmation = await Swal.fire({
                title: t("Delete Availability?"),
                text: t("Slots with existing bookings cannot be deleted."),
                icon: "warning",
                showCancelButton: true,
                confirmButtonText: t("Yes, Delete"),
                cancelButtonText: t("Cancel"),
                confirmButtonColor: "#dc3545",
                reverseButtons: true,
                focusCancel: true,
            });

            if (!confirmation.isConfirmed) return;

            await deleteSlot(
                business.id,
                service.id,
                slot.id
            );

            refresh();

            await notify(
                "success",
                t("Availability deleted successfully."), t
            );
        } catch (requestError) {
            await notify(
                "error",
                getApiError(requestError), t
            );
        } finally {
            setBusy(false);
        }
    }

    const cards = [
        ["Total Slots", "total", CalendarDays, "green", "All selected service slots"],
        ["Available", "available", CalendarCheck, "gold", "Slots marked available"],
        ["Blocked", "blocked", CalendarX, "green", "Blocked time slots"],
        ["Closed", "closed", Clock, "gold", "Closed time slots"],
    ];

    return (
        <div className="management-page" dir={ar ? "rtl" : "ltr"}>
            <header className="management-header">
                <div>
                    <h1>{t("Availability Management")}</h1>
                    <p>{t("Manage service schedules and booking capacity.")}</p>
                </div>

                <div className="d-flex flex-wrap gap-2">
                <Link to="/owner/bookings" className="management-secondary-btn">{t("Manage bookings")}</Link>
                <button
                    className="management-primary-btn"
                    disabled={loading || busy || !manageable || Boolean(error)}
                    onClick={() => setModal({ mode: "create" })}
                >
                    <Plus size={18} />
                    {t("Add Availability")}
                </button>
                </div>
            </header>

            <div className="dashboard-statistics">
                {cards.map(([label, key, Icon, color, description]) => (
                    <DashboardStatCard
                        key={key}
                        label={t(label)}
                        value={!service || loading || error ? null : statistics[key]}
                        icon={Icon}
                        color={color}
                        description={t(description)}
                    />
                ))}
            </div>

            <section className="management-card">
                <div className="management-filters">
                    <select
                        className="form-select"
                        aria-label={t("Select business")}
                        value={businessId}
                        disabled={busy}
                        onChange={event =>
                            changeBusiness(event.target.value)
                        }
                    >
                        <option value="">{t("Select Business")}</option>

                        {businesses.map(item => (
                            <option key={item.id} value={item.id}>
                                {ownerName(item, ar)}
                            </option>
                        ))}
                    </select>

                    <select
                        className="form-select"
                        aria-label={t("Select service")}
                        value={serviceId}
                        disabled={!businessId || busy || loading}
                        onChange={event =>
                            changeService(event.target.value)
                        }
                    >
                        <option value="">{t("Select Service")}</option>

                        {services.map(item => (
                            <option key={item.id} value={item.id}>
                                {ownerName(item, ar)}
                            </option>
                        ))}
                    </select>

                    <select
                        className="form-select"
                        aria-label={t("Filter by status")}
                        value={status}
                        onChange={event => {
                            setStatus(event.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="">{t("All Statuses")}</option>

                        {slotStatuses.map(item => (
                            <option key={item} value={item}>
                                {t(formatLabel(item))}
                            </option>
                        ))}
                    </select>

                    <button
                        className="management-secondary-btn"
                        disabled={busy || loading}
                        onClick={refresh}
                    >
                        <RotateCcw size={16} />
                        {t("Refresh")}
                    </button>
                </div>

                {error && (
                    <div className="alert alert-danger" role="alert">
                        {error}
                    </div>
                )}

                {service && !canPublishSlot(business, service) && (
                    <div className="alert alert-warning">
                        {t("This service is not currently eligible for available slots.")}
                    </div>
                )}

                {service && !loading && !error && (
                    <div className="px-3 py-3 border-bottom">
                        <div className="d-flex flex-wrap gap-2 align-items-center justify-content-between mb-2">
                            <div>
                                <h6 className="fw-bold mb-1">{t("Weekly schedule")}</h6>
                                <p className="small text-muted mb-0">{t("Select a day to filter the schedule.")}</p>
                            </div>
                            <div className="d-flex flex-wrap gap-2">
                                <button type="button" className="management-secondary-btn" onClick={() => moveWeek(-7)}>{t("Previous week")}</button>
                                <button type="button" className="management-secondary-btn" onClick={() => { setWeek(weekStart(jordanDay())); setSelectedDay(""); setPage(1); }}>{t("This week")}</button>
                                <button type="button" className="management-secondary-btn" onClick={() => moveWeek(7)}>{t("Next week")}</button>
                            </div>
                        </div>
                        <div className="d-flex flex-wrap gap-2" aria-label={t("Weekly schedule")}>
                            <button type="button" aria-pressed={!selectedDay} className={!selectedDay ? "management-primary-btn" : "management-secondary-btn"} onClick={() => { setSelectedDay(""); setPage(1); }}>{t("All dates")}</button>
                            {weekDays(week).map(day => (
                                <button type="button" key={day} aria-pressed={selectedDay === day} aria-label={dayLabel(day, ar) + ": " + slotsOnDay(statusFiltered, day).length + (ar ? " مواعيد" : " slots")}
                                    className={selectedDay === day ? "management-primary-btn" : "management-secondary-btn"}
                                    onClick={() => { setSelectedDay(day); setPage(1); }}>
                                    <span>{dayLabel(day, ar)}</span>
                                    <span className="fw-bold">{slotsOnDay(statusFiltered, day).length}</span>
                                </button>
                            ))}
                        </div>
                        <p className="small text-muted mb-0 mt-2">{t("All times are in Jordan time (Asia/Amman).")} {t("Configured capacity, not remaining seats.")}</p>
                    </div>
                )}
                <div className="table-responsive">
                    <CompactDashboardTable primaryColumns={[1, 2, 3, 4, 5]} className="table management-table" aria-busy={loading}>
                        <thead>
                            <tr>
                                {[
                                    "ID", "Start Date", "End Date",
                                    "Capacity", "Price (JOD)",
                                    "Status", "Actions",
                                ].map(label => (
                                    <th key={label} scope="col">
                                        {t(label)}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {loading || error || !service || !rows.length ? (
                                <tr>
                                    <td colSpan={7} className="text-center py-4 text-muted">
                                        {t(error
                                            ? "Unable to load availability."
                                            : loading
                                                ? "Loading availability..."
                                                : !service
                                                    ? "Select a business and service."
                                                    : "No availability slots found.")}
                                    </td>
                                </tr>
                            ) : rows.map(slot => (
                                <tr key={slot.id}>
                                    <td>{slot.id}</td>
                                    <td>{scheduleDate(slot.starts_at, ar)}</td>
                                    <td>{scheduleDate(slot.ends_at, ar)}</td>
                                    <td>{slot.capacity}</td>

                                    <td>
                                        {Number(
                                            slot.price_override ?? service.price
                                        ).toFixed(3)}
                                    </td>

                                    <td>
                                        <SlotBadge status={slot.status} t={t} />
                                    </td>

                                    <td>
                                        <div className="d-flex gap-2">
                                            <button
                                                className="management-action-btn"
                                                title={t("View Availability")}
                                                aria-label={t("View Availability")}
                                                disabled={busy}
                                                onClick={() => setModal({
                                                    mode: "view", slot
                                                })}
                                            >
                                                <Eye size={16} />
                                            </button>

                                            <button
                                                className="management-action-btn"
                                                title={t("Edit Availability")}
                                                aria-label={t("Edit Availability")}
                                                disabled={
                                                    busy
                                                    || !manageable

                                                }
                                                onClick={() => {
                                                    if (new Date(slot.starts_at).getTime() <= Date.now()) {
                                                        void notify("error", t("Past availability cannot be edited."), t);
                                                        return;
                                                    }
                                                    setModal({ mode: "edit", slot });
                                                }}
                                            >
                                                <Pencil size={16} />
                                            </button>

                                            <button
                                                className="management-action-btn danger"
                                                title={t("Delete Availability")}
                                                aria-label={t("Delete Availability")}
                                                disabled={busy || !manageable}
                                                onClick={() => remove(slot)}
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </CompactDashboardTable>
                </div>

                <div className="management-pagination">
                    <span aria-live="polite">
                        {loading ? t("Loading...") : error ? t("Unable to load") : ar
                            ? `عرض ${filtered.length ? offset + 1 : 0}–${offset + rows.length} من ${filtered.length} موعد`
                            : `Showing ${filtered.length ? offset + 1 : 0}–${offset + rows.length} of ${filtered.length} slots`}
                    </span>

                    <div className="d-flex align-items-center gap-2">
                        <button
                            className="management-secondary-btn"
                            aria-label={t("Previous page")}
                            disabled={loading || Boolean(error) || currentPage <= 1}
                            onClick={() => setPage(currentPage - 1)}
                        >
                            <ChevronLeft size={17} />
                        </button>

                        <span className="management-current-page">
                            {currentPage}
                        </span>

                        <button
                            className="management-secondary-btn"
                            aria-label={t("Next page")}
                            disabled={loading || Boolean(error) || currentPage >= lastPage}
                            onClick={() => setPage(currentPage + 1)}
                        >
                            <ChevronRight size={17} />
                        </button>
                    </div>
                </div>
            </section>

            {modal?.mode === "view" && business && service && (
                <SlotDetails
                    ar={ar}
                    t={t}
                    slot={modal.slot}
                    business={business}
                    service={service}
                    onClose={() => setModal(null)}
                />
            )}

            {["create", "edit"].includes(modal?.mode)
                && business && service && (
                    <SlotForm
                        ar={ar}
                        t={t}
                        slot={modal.slot}
                        business={business}
                        service={service}
                        onClose={() => setModal(null)}
                        onSaved={() => {
                            setModal(null);
                            refresh();
                        }}
                    />
                )}
        </div>
    );
}
