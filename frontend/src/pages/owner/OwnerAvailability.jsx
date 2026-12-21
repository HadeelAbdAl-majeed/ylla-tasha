import { useEffect, useState } from "react";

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
    formatSlotDate, slotStatistics,
} from "../../utils/availabilityRules";

function formatLabel(value) {
    return value
        ? value.charAt(0).toUpperCase() + value.slice(1)
        : "-";
}

function notify(icon, text) {
    return Swal.fire({
        icon,
        title: icon === "success" ? "Success" : "Error",
        text,
        confirmButtonColor: "#197653",
    });
}

function SlotBadge({ status }) {
    const color = {
        available: "success",
        blocked: "warning",
        closed: "neutral",
    }[status] ?? "neutral";

    return (
        <span className={`management-badge ${color}`}>
            {formatLabel(status)}
        </span>
    );
}

function SlotForm({
    slot, business, service, onClose, onSaved,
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

        setError(validation);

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
                slot
                    ? "Availability updated successfully."
                    : "Availability created successfully."
            );
        } catch (requestError) {
            setError(getApiError(requestError));
        } finally {
            setBusy(false);
        }
    }

    return (
        <ManagementModal
            title={slot ? "Edit Availability" : "Add Availability"}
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
                                Service Information
                            </h6>

                            <div className="row g-3">
                                <div className="col-md-6">
                                    <label className="form-label" htmlFor="slot-business">
                                        Business
                                    </label>
                                    <input
                                        id="slot-business"
                                        className="form-control"
                                        value={business.name_en}
                                        readOnly
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label className="form-label" htmlFor="slot-service">
                                        Service
                                    </label>
                                    <input
                                        id="slot-service"
                                        className="form-control"
                                        value={service.name_en}
                                        readOnly
                                    />
                                </div>
                            </div>

                            <hr className="my-4" />

                            <h6 className="fw-bold mb-3">
                                Schedule &amp; Capacity
                            </h6>

                            <p className="text-muted small">
                                All times are in Jordan time (Asia/Amman).
                            </p>

                            <div className="row g-3">
                                {[
                                    ["starts_at", "Start Date & Time"],
                                    ["ends_at", "End Date & Time"],
                                ].map(([name, label]) => (
                                    <div className="col-md-6" key={name}>
                                        <label className="form-label" htmlFor={`slot-${name}`}>
                                            {label} *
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
                                        Capacity *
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
                                            Service limit: {service.capacity}
                                        </small>
                                    )}
                                </div>

                                <div className="col-md-6">
                                    <label className="form-label" htmlFor="slot-status">
                                        Status *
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
                                                {formatLabel(status)}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <hr className="my-4" />

                            <h6 className="fw-bold mb-3">
                                Pricing
                            </h6>

                            <div className="row g-3">
                                <div className="col-md-6">
                                    <label className="form-label" htmlFor="slot-base-price">
                                        Service Price (JOD)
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
                                        Price Override (JOD)
                                    </label>

                                    <input
                                        id="slot-override"
                                        name="price_override"
                                        type="number"
                                        min="0"
                                        max="999999999.999"
                                        step="0.001"
                                        className="form-control"
                                        placeholder="Use service price"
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
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="management-primary-btn"
                            disabled={busy}
                        >
                            {busy ? "Saving..." : "Save Availability"}
                        </button>
                    </div>
                </form>
            )}
        </ManagementModal>
    );
}

function SlotDetails({ slot, business, service, onClose }) {
    const details = [
        ["ID", slot.id],
        ["Business", business.name_en],
        ["Service", service.name_en],
        ["Start Date", formatSlotDate(slot.starts_at)],
        ["End Date", formatSlotDate(slot.ends_at)],
        ["Capacity", slot.capacity],
        ["Price Override", slot.price_override ?? "Service price"],
        ["Status", formatLabel(slot.status)],
        ["Created At", formatSlotDate(slot.created_at)],
        ["Updated At", formatSlotDate(slot.updated_at)],
    ];

    return (
        <ManagementModal
            title="Availability Details"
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
                                <strong>{label}</strong>
                                <span>{value ?? "-"}</span>
                            </div>
                        ))}
                    </div>

                    <div className="modal-footer">
                        <button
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

export default function OwnerAvailability() {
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

    useEffect(() => {
        const controller = new AbortController();

        async function load() {
            try {
                const data = await getBusinesses(
                    controller.signal
                );

                if (controller.signal.aborted) return;

                setBusinesses(data);
                setError("");
                setLoading(false);
            } catch (requestError) {
                if (controller.signal.aborted) return;

                setError(getApiError(requestError));
                setLoading(false);
            }
        }

        void load();

        return () => controller.abort();
    }, [version]);

    useEffect(() => {
        if (!businessId) return;

        const controller = new AbortController();

        async function load() {
            try {
                const data = await getServices(
                    businessId,
                    controller.signal
                );

                if (controller.signal.aborted) return;

                setServices(data);
                setLoading(false);
            } catch (requestError) {
                if (controller.signal.aborted) return;

                setError(getApiError(requestError));
                setLoading(false);
            }
        }

        void load();

        return () => controller.abort();
    }, [businessId, version]);

    useEffect(() => {
        if (!businessId || !serviceId) return;

        const controller = new AbortController();

        async function load() {
            try {
                const data = await getSlots(
                    businessId,
                    serviceId,
                    controller.signal
                );

                if (controller.signal.aborted) return;

                setSlots(data);
                setError("");
                setLoading(false);
            } catch (requestError) {
                if (controller.signal.aborted) return;

                setError(getApiError(requestError));
                setLoading(false);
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

    const filtered = slots.filter(
        slot => !status || slot.status === status
    );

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
        setStatus("");
        setPage(1);
        setError("");
        setLoading(Boolean(value));
    }

    function changeService(value) {
        setServiceId(value);
        setSlots([]);
        setPage(1);
        setError("");
        setLoading(Boolean(value));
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
                title: "Delete Availability?",
                text: "Slots with existing bookings cannot be deleted.",
                icon: "warning",
                showCancelButton: true,
                confirmButtonText: "Yes, Delete",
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
                "Availability deleted successfully."
            );
        } catch (requestError) {
            await notify(
                "error",
                getApiError(requestError)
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
        <div className="management-page">
            <header className="management-header">
                <div>
                    <h1>Availability Management</h1>
                    <p>Manage service schedules and booking capacity.</p>
                </div>

                <button
                    className="management-primary-btn"
                    disabled={loading || busy || !manageable || Boolean(error)}
                    onClick={() => setModal({ mode: "create" })}
                >
                    <Plus size={18} />
                    Add Availability
                </button>
            </header>

            <div className="dashboard-statistics">
                {cards.map(([label, key, Icon, color, description]) => (
                    <DashboardStatCard
                        key={key}
                        label={label}
                        value={statistics[key]}
                        icon={Icon}
                        color={color}
                        description={description}
                    />
                ))}
            </div>

            <section className="management-card">
                <div className="management-filters">
                    <select
                        className="form-select"
                        aria-label="Select business"
                        value={businessId}
                        disabled={busy}
                        onChange={event =>
                            changeBusiness(event.target.value)
                        }
                    >
                        <option value="">Select Business</option>

                        {businesses.map(item => (
                            <option key={item.id} value={item.id}>
                                {item.name_en}
                            </option>
                        ))}
                    </select>

                    <select
                        className="form-select"
                        aria-label="Select service"
                        value={serviceId}
                        disabled={!businessId || busy}
                        onChange={event =>
                            changeService(event.target.value)
                        }
                    >
                        <option value="">Select Service</option>

                        {services.map(item => (
                            <option key={item.id} value={item.id}>
                                {item.name_en}
                            </option>
                        ))}
                    </select>

                    <select
                        className="form-select"
                        aria-label="Filter by status"
                        value={status}
                        onChange={event => {
                            setStatus(event.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="">All Statuses</option>

                        {slotStatuses.map(item => (
                            <option key={item} value={item}>
                                {formatLabel(item)}
                            </option>
                        ))}
                    </select>

                    <button
                        className="management-secondary-btn"
                        disabled={busy}
                        onClick={refresh}
                    >
                        <RotateCcw size={16} />
                        Refresh
                    </button>
                </div>

                {error && (
                    <div className="alert alert-danger" role="alert">
                        {error}
                    </div>
                )}

                {service && !canPublishSlot(business, service) && (
                    <div className="alert alert-warning">
                        This service is not currently eligible for available slots.
                    </div>
                )}

                <div className="table-responsive">
                    <table className="table management-table">
                        <thead>
                            <tr>
                                {[
                                    "ID", "Start Date", "End Date",
                                    "Capacity", "Price (JOD)",
                                    "Status", "Actions",
                                ].map(label => (
                                    <th key={label} scope="col">
                                        {label}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {loading || error || !service || !rows.length ? (
                                <tr>
                                    <td colSpan={7} className="text-center py-4 text-muted">
                                        {error
                                            ? "Unable to load availability."
                                            : loading
                                                ? "Loading availability..."
                                                : !service
                                                    ? "Select a business and service."
                                                    : "No availability slots found."}
                                    </td>
                                </tr>
                            ) : rows.map(slot => (
                                <tr key={slot.id}>
                                    <td>{slot.id}</td>
                                    <td>{formatSlotDate(slot.starts_at)}</td>
                                    <td>{formatSlotDate(slot.ends_at)}</td>
                                    <td>{slot.capacity}</td>

                                    <td>
                                        {Number(
                                            slot.price_override ?? service.price
                                        ).toFixed(3)}
                                    </td>

                                    <td>
                                        <SlotBadge status={slot.status} />
                                    </td>

                                    <td>
                                        <div className="d-flex gap-2">
                                            <button
                                                className="management-action-btn"
                                                title="View Availability"
                                                aria-label="View Availability"
                                                disabled={busy}
                                                onClick={() => setModal({
                                                    mode: "view", slot
                                                })}
                                            >
                                                <Eye size={16} />
                                            </button>

                                            <button
                                                className="management-action-btn"
                                                title="Edit Availability"
                                                aria-label="Edit Availability"
                                                disabled={
                                                    busy
                                                    || !manageable

                                                }
                                                onClick={() => {
                                                    if (new Date(slot.starts_at).getTime() <= Date.now()) {
                                                        void notify("error", "Past availability cannot be edited.");
                                                        return;
                                                    }
                                                    setModal({ mode: "edit", slot });
                                                }}
                                            >
                                                <Pencil size={16} />
                                            </button>

                                            <button
                                                className="management-action-btn danger"
                                                title="Delete Availability"
                                                aria-label="Delete Availability"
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
                    </table>
                </div>

                <div className="management-pagination">
                    <span>
                        Showing {filtered.length ? offset + 1 : 0}
                        {" - "}
                        {offset + rows.length}
                        {" of "}
                        {filtered.length} slots
                    </span>

                    <div className="d-flex align-items-center gap-2">
                        <button
                            className="management-secondary-btn"
                            aria-label="Previous page"
                            disabled={loading || currentPage <= 1}
                            onClick={() => setPage(currentPage - 1)}
                        >
                            <ChevronLeft size={17} />
                        </button>

                        <span className="management-current-page">
                            {currentPage}
                        </span>

                        <button
                            className="management-secondary-btn"
                            aria-label="Next page"
                            disabled={loading || currentPage >= lastPage}
                            onClick={() => setPage(currentPage + 1)}
                        >
                            <ChevronRight size={17} />
                        </button>
                    </div>
                </div>
            </section>

            {modal?.mode === "view" && business && service && (
                <SlotDetails
                    slot={modal.slot}
                    business={business}
                    service={service}
                    onClose={() => setModal(null)}
                />
            )}

            {["create", "edit"].includes(modal?.mode)
                && business && service && (
                    <SlotForm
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