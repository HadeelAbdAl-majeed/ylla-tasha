import { verificationText } from "./adminVerificationPresentation.mjs";
import { catalogPageSize } from "./adminCatalogRules.mjs";
import { validateDateRange } from "./bookingRules.js";
const labels = {
  "Booking Details": "تفاصيل الحجز",
  "Loading booking details...": "جارٍ تحميل تفاصيل الحجز...",
  "Booking Information": "معلومات الحجز",
  "Booking ID": "رقم الحجز",
  "Booking Number": "رمز الحجز",
  "No Offer": "بدون عرض",
  "Customer Information": "معلومات العميل",
  "Customer": "العميل",
  "Unavailable Customer": "عميل غير متاح",
  "Service & Schedule": "الخدمة والموعد",
  "Starts At": "وقت البداية",
  "Ends At": "وقت النهاية",
  "Scheduled At": "الموعد",
  "Financial Information": "المعلومات المالية",
  "Unit Price": "سعر الوحدة",
  "Subtotal": "المجموع الفرعي",
  "Discount": "الخصم",
  "Total Amount": "المبلغ الإجمالي",
  "Commission Rate": "نسبة العمولة",
  "Commission Amount": "مبلغ العمولة",
  "Currency": "العملة",
  "Booking Timeline": "التسلسل الزمني للحجز",
  "Expires At": "وقت الانتهاء",
  "Confirmed At": "وقت التأكيد",
  "Checked In At": "وقت تسجيل الوصول",
  "Completed At": "وقت الإكمال",
  "Cancelled At": "وقت الإلغاء",
  "Cancellation Reason": "سبب الإلغاء",
  "Quantity": "الكمية",
  "Total Bookings": "إجمالي الحجوزات",
  "All booking records": "جميع سجلات الحجز",
  "Confirmed": "مؤكد",
  "Confirmed reservations": "الحجوزات المؤكدة",
  "Completed": "مكتمل",
  "Completed reservations": "الحجوزات المكتملة",
  "Pending Payment": "بانتظار الدفع",
  "Awaiting payment": "بانتظار الدفع",
  "Expired": "منتهي",
  "No Show": "لم يحضر",
  "Bookings Management": "إدارة الحجوزات",
  "Monitor and manage platform reservations.": "متابعة حجوزات المنصة.",
  "Search bookings...": "ابحث عن الحجوزات...",
  "Search bookings": "البحث عن الحجوزات",
  "Booking status": "حالة الحجز",
  "Payment type": "نوع الدفع",
  "Created From": "تاريخ الإنشاء من",
  "Created To": "تاريخ الإنشاء إلى",
  "From (Jordan time)": "من (بتوقيت الأردن)",
  "To (Jordan time)": "إلى (بتوقيت الأردن)",
  "Date filter basis": "نوع تاريخ البحث",
  "Created date": "تاريخ الإنشاء",
  "Scheduled date": "تاريخ الموعد",
  "Loading bookings...": "جارٍ تحميل الحجوزات...",
  "Unable to load bookings.": "تعذر تحميل الحجوزات.",
  "No bookings found.": "لا توجد حجوزات.",
  "End date must be on or after the start date.": "يجب ألا يسبق تاريخ النهاية تاريخ البداية.",
  "View Booking": "عرض الحجز",
  "Invalid date range": "نطاق تاريخ غير صحيح",
  "Loading...": "جارٍ التحميل...",
  "Unable to load": "تعذر التحميل",
  "Availability Slots": "مواعيد التوفر",
  "Monitor scheduled slots and capacity.": "متابعة المواعيد والسعة.",
  "Search service or business": "البحث عن الخدمة أو النشاط",
  "Search service or business...": "ابحث عن الخدمة أو النشاط...",
  "Service ID": "رقم الخدمة",
  "Available": "متاح",
  "Blocked": "محظور",
  "Closed": "مغلق",
  "Slot status": "حالة الموعد",
  "Configured Capacity": "السعة المحددة",
  "Effective Capacity": "السعة الفعلية",
  "Occupied Quantity": "السعة المشغولة",
  "Remaining Capacity": "السعة المتبقية",
  "Price Override": "السعر الخاص بالموعد",
  "Matching Slots": "المواعيد المطابقة",
  "Matching slots across all pages": "المواعيد المطابقة عبر كل الصفحات",
  "Slots on this page": "المواعيد في هذه الصفحة",
  "Current Page": "الصفحة الحالية",
  "Loading slots...": "جارٍ تحميل المواعيد...",
  "Unable to load slots.": "تعذر تحميل المواعيد.",
  "No slots found.": "لا توجد مواعيد.",
  "Remaining capacity is a capacity snapshot, not a guarantee of bookability.": "السعة المتبقية لقطة لحظية ولا تضمن إمكانية الحجز.",
  "Enter a positive service ID.": "أدخل رقم خدمة موجباً.",
  "Date filters use Jordan time.": "التواريخ بتوقيت الأردن.",
  "Slot Details": "تفاصيل الموعد",
  "View Slot": "عرض الموعد"
};
export function bookingText(language, value) {
    return language === "ar" && Object.hasOwn(labels,value) ? labels[value] : verificationText(language,value);
}
export function slotFilterError(filters) {
    if (filters.service_id && !/^[1-9]\d{0,17}$/.test(filters.service_id.trim())) return "Enter a positive service ID.";
    return validateDateRange(filters.date_from, filters.date_to);
}
export function makeSlotParams(filters, page, perPage) {
    const params = { page, per_page: catalogPageSize(perPage) };
    for (const key of ["search","service_id","status","date_from","date_to"]) {
        const value = String(filters[key] ?? "").trim();
        if (value) params[key] = value;
    }
    return params;
}
export function capacityDisplay(value) {
    return Number.isInteger(value) && value >= 0 ? String(value) : "—";
}
