import { toDateInput } from "./availabilityRules.js";

const arabic = {
    "Availability Management": "إدارة المواعيد",
    "Manage service schedules and booking capacity.": "إدارة مواعيد الخدمات والسعة المحددة للحجز.",
    "Add Availability": "إضافة موعد",
    "Edit Availability": "تعديل الموعد",
    "View Availability": "عرض الموعد",
    "Delete Availability": "حذف الموعد",
    "Availability Details": "تفاصيل الموعد",
    "Service Information": "معلومات الخدمة",
    "Business": "المنشأة",
    "Service": "الخدمة",
    "Schedule & Capacity": "الموعد والسعة",
    "All times are in Jordan time (Asia/Amman).": "جميع المواعيد بتوقيت الأردن (آسيا/عمّان).",
    "Start Date & Time": "تاريخ ووقت البداية",
    "End Date & Time": "تاريخ ووقت النهاية",
    "Capacity": "السعة المحددة",
    "Status": "الحالة",
    "Pricing": "التسعير",
    "Service Price (JOD)": "سعر الخدمة (د.أ)",
    "Price Override (JOD)": "سعر خاص للموعد (د.أ)",
    "Use service price": "استخدم سعر الخدمة",
    "Service price": "سعر الخدمة",
    "Service limit:": "الحد الأقصى للخدمة:",
    "Cancel": "إلغاء",
    "Saving...": "جارٍ الحفظ...",
    "Save Availability": "حفظ الموعد",
    "ID": "الرقم",
    "Start Date": "البداية",
    "End Date": "النهاية",
    "Price Override": "السعر الخاص",
    "Created At": "تاريخ الإنشاء",
    "Updated At": "آخر تحديث",
    "Close": "إغلاق",
    "Delete Availability?": "حذف الموعد؟",
    "Slots with existing bookings cannot be deleted.": "لا يمكن حذف المواعيد المرتبطة بحجوزات.",
    "Yes, Delete": "نعم، حذف",
    "Success": "تم بنجاح",
    "Error": "خطأ",
    "Availability updated successfully.": "تم تحديث الموعد بنجاح.",
    "Availability created successfully.": "تم إنشاء الموعد بنجاح.",
    "Availability deleted successfully.": "تم حذف الموعد بنجاح.",
    "Past availability cannot be edited.": "لا يمكن تعديل موعد بدأ بالفعل.",
    "Total Slots": "إجمالي المواعيد",
    "All selected service slots": "جميع مواعيد الخدمة المحددة",
    "Available": "متاح",
    "Slots marked available": "مواعيد حالتها متاحة",
    "Blocked": "محجوب",
    "Blocked time slots": "المواعيد المحجوبة",
    "Closed": "مغلق",
    "Closed time slots": "المواعيد المغلقة",
    "Select business": "اختر المنشأة",
    "Select Business": "اختر المنشأة",
    "Select service": "اختر الخدمة",
    "Select Service": "اختر الخدمة",
    "Filter by status": "تصفية حسب الحالة",
    "All Statuses": "جميع الحالات",
    "Refresh": "تحديث",
    "This service is not currently eligible for available slots.": "لا يمكن إتاحة مواعيد الحجز لهذه الخدمة حالياً.",
    "Price (JOD)": "السعر (د.أ)",
    "Actions": "الإجراءات",
    "Unable to load availability.": "تعذر تحميل المواعيد.",
    "Loading availability...": "جارٍ تحميل المواعيد...",
    "Select a business and service.": "اختر منشأة وخدمة أولاً.",
    "No availability slots found.": "لا توجد مواعيد مطابقة.",
    "Previous page": "الصفحة السابقة",
    "Next page": "الصفحة التالية",
    "This service cannot manage availability.": "لا يمكن إدارة مواعيد هذه الخدمة.",
    "Start date must be in the future.": "يجب أن يكون تاريخ البداية في المستقبل.",
    "End date must be after start date.": "يجب أن تكون النهاية بعد البداية.",
    "Enter a valid capacity.": "أدخل سعة صحيحة.",
    "Capacity exceeds service limit.": "السعة تتجاوز حد الخدمة.",
    "Invalid slot status.": "حالة الموعد غير صالحة.",
    "Service is not bookable.": "الخدمة غير قابلة للحجز.",
    "Enter a valid price with up to 3 decimals.": "أدخل سعراً صحيحاً حتى ثلاث منازل عشرية.",
    "Invalid price for this payment type.": "السعر غير مناسب لنوع الدفع.",
    "Override must exceed the deposit.": "يجب أن يتجاوز السعر الخاص مبلغ العربون.",
    "Bookings Management": "إدارة الحجوزات",
    "Monitor and manage reservations for your businesses.": "متابعة حجوزات منشآتك وإدارتها.",
    "Total Bookings": "إجمالي الحجوزات",
    "All booking records": "جميع سجلات الحجوزات",
    "Confirmed": "مؤكد",
    "Confirmed reservations": "الحجوزات المؤكدة",
    "Completed": "مكتمل",
    "Completed reservations": "الحجوزات المكتملة",
    "Pending Payment": "بانتظار الدفع",
    "Awaiting payment": "بانتظار إتمام الدفع",
    "Cancelled": "ملغى",
    "Expired": "منتهي الصلاحية",
    "No Show": "عدم الحضور",
    "Loading bookings...": "جارٍ تحميل الحجوزات...",
    "Unable to load bookings.": "تعذر تحميل الحجوزات.",
    "No bookings found.": "لا توجد حجوزات مطابقة.",
    "Search bookings...": "ابحث في الحجوزات...",
    "Search bookings": "بحث الحجوزات",
    "Booking status": "حالة الحجز",
    "Payment type": "نوع الدفع",
    "All Payment Types": "جميع طرق الدفع",
    "Full Payment": "الدفع الكامل",
    "Deposit": "عربون",
    "Pay On Arrival": "الدفع عند الوصول",
    "Free Reservation": "حجز مجاني",
    "Created From": "تاريخ الإنشاء من",
    "Created To": "تاريخ الإنشاء إلى",
    "Reset": "إعادة ضبط",
    "Retry": "إعادة المحاولة",
    "Booking Number": "رقم الحجز",
    "Customer": "العميل",
    "Scheduled At": "موعد الحجز",
    "Quantity": "العدد",
    "Total Amount": "المبلغ الإجمالي",
    "Payment Type": "نوع الدفع",
    "View Booking": "عرض الحجز",
    "Invalid date range": "نطاق التاريخ غير صالح",
    "Loading...": "جارٍ التحميل...",
    "Unable to load": "تعذر التحميل",
    "End date must be on or after the start date.": "يجب أن يوافق تاريخ النهاية تاريخ البداية أو يليه.",
    "Booking Details": "تفاصيل الحجز",
    "Loading booking details...": "جارٍ تحميل تفاصيل الحجز...",
    "Booking updated successfully.": "تم تحديث الحجز بنجاح.",
    "Booking Information": "معلومات الحجز",
    "Booking ID": "معرّف الحجز",
    "Offer": "العرض",
    "No Offer": "بدون عرض",
    "Customer Information": "معلومات العميل",
    "Email": "البريد الإلكتروني",
    "Phone": "الهاتف",
    "Service & Schedule": "الخدمة والموعد",
    "Service Type": "نوع الخدمة",
    "Pricing Unit": "وحدة التسعير",
    "Starts At": "وقت البداية",
    "Ends At": "وقت النهاية",
    "Financial Information": "المعلومات المالية",
    "Unit Price": "سعر الوحدة",
    "Subtotal": "المجموع الفرعي",
    "Discount": "الخصم",
    "Deposit Amount": "مبلغ العربون",
    "Commission Rate": "نسبة العمولة",
    "Commission Amount": "مبلغ العمولة",
    "Currency": "العملة",
    "Booking Timeline": "مراحل الحجز",
    "Expires At": "وقت انتهاء الصلاحية",
    "Confirmed At": "وقت التأكيد",
    "Checked In At": "وقت تسجيل الوصول",
    "Completed At": "وقت الإكمال",
    "Cancelled At": "وقت الإلغاء",
    "Cancellation Reason": "سبب الإلغاء",
    "Unavailable Customer": "عميل غير متاح",
    "Booking Actions": "إجراءات الحجز",
    "Cancel Booking": "إلغاء الحجز",
    "Check In": "تسجيل الوصول",
    "Complete Booking": "إكمال الحجز",
    "This action is no longer available.": "لم يعد هذا الإجراء متاحاً.",
    "Reason must not exceed 1000 characters.": "سبب الإلغاء يجب ألا يتجاوز 1000 حرف.",
    "No booking actions are currently available.": "لا توجد إجراءات متاحة حالياً.",
    "Cancellation is subject to payment reconciliation and the booking cancellation policy.": "يخضع الإلغاء لتسوية المدفوعات وسياسة إلغاء الحجز.",
    "Confirm that this booking is ready for the selected action.": "تأكد من جاهزية الحجز لتنفيذ الإجراء المحدد.",
    "Back": "رجوع",
    "Confirm": "تأكيد",
    "Processing...": "جارٍ التنفيذ...",
    "Ready to complete.": "الحجز جاهز للإكمال.",
    "Check-in is available now.": "تسجيل الوصول متاح الآن.",
    "Schedule": "جدول المواعيد",
    "Manage bookings": "إدارة الحجوزات",
    "Manage availability": "إدارة المواعيد",
    "Previous week": "الأسبوع السابق",
    "Next week": "الأسبوع التالي",
    "This week": "هذا الأسبوع",
    "All dates": "كل التواريخ",
    "Weekly schedule": "جدول الأسبوع",
    "Configured capacity, not remaining seats.": "السعة المحددة للموعد، وليست المقاعد المتبقية.",
    "Date filters use booking creation dates; scheduled times are shown in Jordan time.": "الفلترة حسب تاريخ إنشاء الحجز، وتظهر المواعيد بتوقيت الأردن.",
    "All business bookings (before filters)": "جميع حجوزات المنشآت قبل الفلترة",
    "Select a day to filter the schedule.": "اختر يوماً لتصفية المواعيد.",
    "Check-in opens at the scheduled start.": "يبدأ تسجيل الوصول عند بداية الموعد.",
    "Completion becomes available at the scheduled end after check-in.": "يتاح إكمال الحجز بعد نهاية الموعد وتسجيل الوصول.",
    "The check-in window has ended.": "انتهت فترة تسجيل الوصول.",
    "This booking has no valid schedule.": "لا يوجد موعد صالح لهذا الحجز.",
    "Awaiting payment or cancellation before the scheduled start.": "بانتظار الدفع، ويمكن الإلغاء قبل بداية الموعد.",
    "Awaiting payment.": "بانتظار الدفع.",
    "This booking is no longer actionable.": "لا يمكن تنفيذ إجراءات إضافية على هذا الحجز.",
    "Cancellation and check-in follow the scheduled time.": "الإلغاء وتسجيل الوصول حسب وقت الموعد."
};

export function ownerText(ar, value) {
    return ar && Object.hasOwn(arabic, value) ? arabic[value] : value;
}

export function ownerName(item, ar) {
    return (ar ? item?.name_ar || item?.name_en : item?.name_en || item?.name_ar) || "—";
}

export function jordanDay(value = Date.now()) {
    return toDateInput(value).slice(0, 10);
}

export function shiftDay(day, count) {
    const date = new Date(day + "T00:00:00Z");
    if (!Number.isFinite(date.getTime())) return "";
    date.setUTCDate(date.getUTCDate() + count);
    return date.toISOString().slice(0, 10);
}

// Jordan calendar week begins Sunday; arithmetic is on civil dates (not browser time).
export function weekStart(day) {
    const date = new Date(day + "T00:00:00Z");
    return Number.isFinite(date.getTime()) ? shiftDay(day, -date.getUTCDay()) : "";
}

export function weekDays(anchor) {
    return [0, 1, 2, 3, 4, 5, 6].map(index => shiftDay(anchor, index));
}

export function slotsOnDay(slots, day) {
    if (!day) return slots;
    const start = Date.parse(day + "T00:00:00+03:00");
    const end = Date.parse(shiftDay(day, 1) + "T00:00:00+03:00");
    return slots.filter(slot => {
        const from = Date.parse(slot.starts_at);
        const to = Date.parse(slot.ends_at);
        return Number.isFinite(from) && Number.isFinite(to)
            && to > from && from < end && to > start;
    });
}

export function dayLabel(day, ar) {
    return new Intl.DateTimeFormat(ar ? "ar-JO" : "en-GB", {
        timeZone: "UTC", weekday: "short", day: "numeric", month: "short",
    }).format(new Date(day + "T00:00:00Z"));
}

export function scheduleDate(value, ar) {
    const date = new Date(value ?? "");
    if (!Number.isFinite(date.getTime())) return "—";
    return new Intl.DateTimeFormat(ar ? "ar-JO" : "en-GB", {
        timeZone: "Asia/Amman", dateStyle: "medium", timeStyle: "short",
    }).format(date);
}

export function bookingActionHint(booking, now) {
    if (!Number.isFinite(now)) return "Loading...";
    const start = Date.parse(booking?.availability_slot?.starts_at);
    const end = Date.parse(booking?.availability_slot?.ends_at);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start)
        return "This booking has no valid schedule.";
    if (booking.status === "pending_payment")
        return now < start ? "Awaiting payment or cancellation before the scheduled start." : "Awaiting payment.";
    if (booking.status !== "confirmed") return "This booking is no longer actionable.";
    if (booking.checked_in_at)
        return now < end ? "Completion becomes available at the scheduled end after check-in." : "Ready to complete.";
    if (!booking.checked_in_at && now < start) return "Check-in opens at the scheduled start.";
    if (!booking.checked_in_at && now > end) return "The check-in window has ended.";
    return "Check-in is available now.";
}
