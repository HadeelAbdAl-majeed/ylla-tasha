import { useEffect, useRef, useState } from "react";
import { useOwnerLanguage } from "../../hooks/useOwnerLanguage";
import { ownerText, bookingActionHint } from "../../utils/ownerScheduleRules";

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
    const { ar } = useOwnerLanguage();
    const t = value => ownerText(ar, value);
    const [now, setNow] = useState(() => Date.now());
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

        // Use the same ticking clock snapshot as the rendered action buttons.
        // The API remains authoritative for time-sensitive booking transitions.
        if (!actions[selected]) {
            setError(t("This action is no longer available."));
            return;
        }

        if (
            selected === "cancel"
            && !validateCancellationReason(reason)
        ) {
            setError(t("Reason must not exceed 1000 characters."));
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
            <h6>{t("Booking Actions")}</h6>

            {error && (
                <div className="alert alert-danger" role="alert">
                    {error}
                </div>
            )}

            {!selected && (
                <p className="text-muted small">
                    {t(bookingActionHint(booking, now))}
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
                        {" "}{t(label)}
                    </button>
                ))}
            </div>

            {current && (
                <div className="border rounded p-3 mt-3">
                    <strong>{t("Confirm")}: {t(current.label)}</strong>

                    <p className="small text-muted mt-2">
                        {t(selected === "cancel"
                            ? "Cancellation is subject to payment reconciliation and the booking cancellation policy."
                            : "Confirm that this booking is ready for the selected action.")}
                    </p>

                    {selected === "cancel" && (
                        <>
                            <label
                                htmlFor="bookingCancellationReason"
                                className="form-label"
                            >
                                {t("Cancellation Reason")}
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
                            {t("Back")}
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
                            {t(busy ? "Processing..." : "Confirm")}
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
}
