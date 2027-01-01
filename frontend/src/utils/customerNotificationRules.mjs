const events = Object.freeze({
    booking_confirmed: ["Booking confirmed", "تم تأكيد الحجز", "Your reservation has been confirmed.", "تم تأكيد حجزك بنجاح.", "booking"],
    booking_cancelled: ["Booking cancelled", "تم إلغاء الحجز", "Your reservation was cancelled.", "تم إلغاء حجزك.", "booking"],
    booking_completed: ["Booking completed", "اكتمل الحجز", "Your experience is complete. You can review it in your bookings.", "اكتملت تجربتك. يمكنك تقييمها من حجوزاتك.", "booking"],
    booking_expired: ["Reservation expired", "انتهت مهلة الحجز", "Your reservation has expired.", "انتهت صلاحية الحجز.", "booking"],
    booking_no_show: ["Booking updated", "تحديث الحجز", "Your booking was marked as a no-show.", "تم تسجيل عدم الحضور.", "booking"],
    payment_sandbox_paid: ["Sandbox payment completed", "تم الدفع التجريبي", "The simulated booking payment succeeded. No real charge was made.", "نجحت عملية الدفع التجريبي دون خصم حقيقي.", "payment"],
    payment_sandbox_refunded: ["Sandbox refund completed", "تم الاسترداد التجريبي", "The simulated refund was recorded. No real funds were transferred.", "تم تسجيل الاسترداد التجريبي دون تحويل مالي حقيقي.", "payment"],
    payment_paid: ["Payment completed", "تم الدفع", "A booking payment was recorded.", "تم تسجيل دفعة للحجز.", "payment"],
    payment_refunded: ["Refund completed", "تم الاسترداد", "A booking refund was recorded.", "تم تسجيل استرداد للحجز.", "payment"],
    outing_request: ["New join request", "طلب انضمام جديد", "Someone requested to join your outing.", "لديك طلب جديد للانضمام إلى طلعتك.", "host"],
    outing_withdrawn: ["Join request withdrawn", "تم سحب طلب انضمام", "A participant withdrew from your outing.", "انسحب مشارك من طلعتك.", "host"],
    outing_accepted: ["Join request accepted", "تم قبول طلب الانضمام", "Your request to join an outing was accepted.", "تم قبول طلبك للانضمام إلى الطلعة.", "outing"],
    outing_rejected: ["Join request declined", "تم رفض طلب الانضمام", "Your request to join an outing was declined.", "تم رفض طلبك للانضمام إلى الطلعة.", "outing"],
    outing_cancelled: ["Outing cancelled", "تم إلغاء الطلعة", "An outing you requested or joined was cancelled.", "تم إلغاء طلعة طلبت الانضمام إليها أو شاركت فيها.", "outing"],
    outing_completed: ["Outing completed", "اكتملت الطلعة", "An outing you joined has been completed.", "اكتملت طلعة شاركت فيها.", "outing"],
    outing_closed: ["Outing closed", "أغلقت الطلعة", "An outing ended before your request was accepted.", "انتهت الطلعة قبل قبول طلبك.", "outing"],
    guide_request: ["New guide request", "طلب جولة جديد", "Someone requested a private experience with you.", "لديك طلب جديد لتجربة معك.", "guide_incoming"],
    guide_accepted: ["Guide request accepted", "تم قبول طلب الجولة", "Your guide accepted your visit request.", "وافق المرشد على طلب زيارتك.", "guide_outgoing"],
    guide_rejected: ["Guide request declined", "تم رفض طلب الجولة", "Your guide declined your visit request.", "رفض المرشد طلب زيارتك.", "guide_outgoing"],
    guide_withdrawn: ["Guide request withdrawn", "تم سحب طلب الجولة", "A visitor withdrew their visit request.", "سحب أحد الزوار طلب زيارته.", "guide_incoming"],
    owner_approved: ["Partner application approved", "تم قبول طلب الشراكة", "Your application to become a partner was approved.", "تمت الموافقة على طلب الانضمام كشريك.", "owner"],
    owner_rejected: ["Partner application update", "تحديث طلب الشراكة", "Your partner application was declined. Review its current status.", "تم رفض طلب الشراكة. راجع حالته الحالية.", "owner"],
    review_reply: ["Reply to your review", "رد على تقييمك", "A provider replied to your review.", "رد مقدم الخدمة على تقييمك.", "review"],
    report_reviewing: ["Report under review", "البلاغ قيد المراجعة", "Your report is being reviewed.", "بلاغك قيد المراجعة.", "report"],
    report_resolved: ["Report resolved", "تمت معالجة البلاغ", "Your report has been resolved.", "تمت معالجة بلاغك.", "report"],
    report_dismissed: ["Report closed", "تم إغلاق البلاغ", "Your report was dismissed.", "تم إغلاق بلاغك دون اتخاذ إجراء.", "report"],
});
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const positive = n => Number.isSafeInteger(n) && n > 0;
const natural = n => Number.isSafeInteger(n) && n >= 0;
const date = v => typeof v === "string" && Number.isFinite(Date.parse(v));
export const notificationId = v => typeof v === "string" && uuid.test(v);
export const notificationPage = v => Math.max(1, Math.min(10000, /^\d+$/.test(String(v)) && Number.isSafeInteger(Number(v)) ? Number(v) : 1));
export const notificationFilter = v => v === "unread" ? "unread" : "all";
export function notificationCount(payload) {
    if (!natural(payload?.unread_count)) throw new Error("Invalid notification count");
    return payload.unread_count;
}
export function validateNotifications(payload) {
    notificationCount(payload);
    if (!Array.isArray(payload.items) || !positive(payload.current_page) || !positive(payload.last_page)
        || !natural(payload.total) || payload.items.length > 15) throw new Error("Invalid notifications page");
    const ids = new Set();
    for (const item of payload.items) {
        if (!item || !notificationId(item.id) || ids.has(item.id) || !date(item.created_at)
            || (item.read_at !== null && !date(item.read_at))) throw new Error("Invalid notification");
        ids.add(item.id);
    }
    return payload;
}
export function notificationPresentation(item, ar) {
    const spec = Object.hasOwn(events, item?.event) ? events[item.event] : null;
    const id = item?.subject_id;
    if (!spec || !positive(id)) return {
        title: ar ? "تحديث الحساب" : "Account update", description: ar ? "راجع حسابك للتفاصيل." : "Review your account for details.",
        category: "other", to: "/account"
    };
    const kind = spec[4];
    const to = {
        booking: "/account/bookings/" + id,
        payment: "/account/payments?booking_id=" + id,
        host: "/account/outings/" + id,
        outing: "/account/outings?tab=joined",
        guide_incoming: "/go-with-me?view=requests&direction=incoming",
        guide_outgoing: "/go-with-me?view=requests&direction=outgoing",
        owner: "/account/owner-application",
        review: "/account/reviews",
        report: "/account/reports",
    }[kind];
    return { title: spec[ar ? 1 : 0], description: spec[ar ? 3 : 2], category: kind, to };
}
