import { useEffect, useRef, useState } from "react";

import {
    LogIn,
    CircleCheck,
    XCircle,
} from "lucide-react";

import {
    cancelBooking,
    checkInBooking,
    completeBooking,
} from "../../services/ownerBookingService";

import {
    getBookingActions,
    validateCancellationReason,
} from "../../utils/ownerBookingRules";

import { getApiError } from "../../utils/management";

export default function OwnerBookingActions({
    booking,
    onChanged,
    onBusyChange,
}) {
    const [now, setNow] = useState(null);
    const [busy, setBusy] = useState(false);
    const [selected, setSelected] = useState("");
    const [reason, setReason] = useState("");
    const [error, setError] = useState("");

    const lock = useRef(false);

    useEffect(() => {
        const timer = setInterval(
            () => setNow(Date.now()),
            1000
        );

        return () => clearInterval(timer);
    }, []);

    const actions = getBookingActions(booking, now);

    const options = [
        {
            key: "cancel",
            label: "Cancel Booking",
            icon: XCircle,
            request: cancelBooking,
        },
        {
            key: "checkIn",
            label: "Check In",
            icon: LogIn,
            request: checkInBooking,
        },
        {
            key: "complete",
            label: "Complete Booking",
            icon: CircleCheck,
            request: completeBooking,
        },
    ];

    const current = options.find(
        item => item.key === selected
    );

    function select(key) {
        setSelected(key);
        setReason("");
        setError("");
    }

    async function submit() {
        if (!current || lock.current) return;

        const freshActions = getBookingActions(
            booking,
            now
        );

        if (!freshActions[selected]) {
            setError("This action is no longer available.");
            return;
        }

        if (
            selected === "cancel"
            && !validateCancellationReason(reason)
        ) {
            setError("Reason must not exceed 1000 characters.");
            return;
        }

        lock.current = true;
        setBusy(true);
        onBusyChange?.(true);
        setError("");

        try {
            await current.request(
                booking.id,
                reason.trim()
            );

            setSelected("");
            setReason("");

            onChanged();
        } catch (requestError) {
            setError(getApiError(requestError));
        } finally {
            lock.current = false;
            setBusy(false);
            onBusyChange?.(false);
        }
    }

    return (
        <section className="booking-details-section mt-3">
            <h6>Booking Actions</h6>

            {error && (
                <div className="alert alert-danger" role="alert">
                    {error}
                </div>
            )}

            {!Object.values(actions).some(Boolean) && !selected && (
                <p className="text-muted small">
                    No booking actions are currently available.
                </p>
            )}

            <div className="d-flex flex-wrap gap-2">
                {options.filter(
                    item => actions[item.key]
                ).map(({ key, label, icon: Icon }) => (
                    <button
                        key={key}
                        type="button"
                        disabled={busy}
                        className={
                            key === "cancel"
                                ? "btn btn-outline-danger"
                                : "management-secondary-btn"
                        }
                        onClick={() => select(key)}
                    >
                        <Icon size={16} />
                        {" "}{label}
                    </button>
                ))}
            </div>

            {current && (
                <div className="border rounded p-3 mt-3">
                    <strong>Confirm {current.label}</strong>

                    <p className="small text-muted mt-2">
                        {selected === "cancel"
                            ? "Cancellation is subject to payment reconciliation and the booking cancellation policy."
                            : "Confirm that this booking is ready for the selected action."}
                    </p>

                    {selected === "cancel" && (
                        <>
                            <label
                                htmlFor="bookingCancellationReason"
                                className="form-label"
                            >
                                Cancellation Reason
                            </label>

                            <textarea
                                id="bookingCancellationReason"
                                className="form-control mb-3"
                                rows={3}
                                maxLength={1000}
                                value={reason}
                                disabled={busy}
                                onChange={event =>
                                    setReason(event.target.value)
                                }
                            />
                        </>
                    )}

                    <div className="d-flex gap-2">
                        <button
                            type="button"
                            className="management-secondary-btn"
                            disabled={busy}
                            onClick={() => select("")}
                        >
                            Back
                        </button>

                        <button
                            type="button"
                            className={
                                selected === "cancel"
                                    ? "btn btn-danger"
                                    : "management-primary-btn"
                            }
                            disabled={busy || !actions[selected]}
                            onClick={submit}
                        >
                            {busy ? "Processing..." : "Confirm"}
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
}