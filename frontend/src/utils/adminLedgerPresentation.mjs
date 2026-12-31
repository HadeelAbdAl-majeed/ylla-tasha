import { actionText } from "./adminFinanceActionPresentation.mjs";
import { catalogPageSize } from "./adminCatalogRules.mjs";
const ar = {
    "Financial Ledger": "دفتر الحركات المالية",
    "Inspect recorded financial entries without modifying balances.": "عرض الحركات المالية المسجلة دون تعديل الأرصدة.",
    "Ledger entries are read-only. Amounts are recorded values, not verified bank balances or withdrawable funds.": "الحركات للقراءة فقط. المبالغ قيم مسجلة وليست أرصدة بنكية مؤكدة أو أموالاً قابلة للسحب.",
    "Cash entries": "حركات نقدية مسجلة",
    "Advertising credit": "رصيد إعلاني",
    "Cash": "نقدي",
    "Advertising": "إعلاني",
    "Scope": "التصنيف",
    "Transaction Type": "نوع الحركة",
    "Direction": "الاتجاه",
    "Credit": "دائن",
    "Debit": "مدين",
    "Booking revenue": "إيراد حجز",
    "Commission": "عمولة",
    "Refund": "استرداد",
    "Withdrawal": "سحب",
    "Withdrawal reversal": "عكس سحب",
    "Adjustment": "تسوية قيد",
    "Pending": "معلق",
    "Available": "متاح",
    "Reversed": "معكوس",
    "Matching records": "السجلات المطابقة",
    "Current page records": "سجلات الصفحة الحالية",
    "Totals by currency, scope, status and direction": "الإجماليات حسب العملة والتصنيف والحالة والاتجاه",
    "Totals cover all matching entries, not just the current page. Currencies and advertising credits are not combined.": "تشمل الإجماليات جميع الحركات المطابقة وليس الصفحة الحالية فقط. لا تُجمع العملات أو الأرصدة الإعلانية.",
    "Record Filters": "فلاتر السجلات",
    "Business ID": "رقم النشاط",
    "Business": "النشاط",
    "Currency": "العملة",
    "Status": "الحالة",
    "All": "الكل",
    "Date From": "من تاريخ",
    "Date To": "إلى تاريخ",
    "Jordan time (Asia/Amman)": "توقيت الأردن",
    "Records per page": "عدد السجلات في الصفحة",
    "Apply filters": "تطبيق الفلاتر",
    "Reset": "إعادة ضبط",
    "Refresh": "تحديث",
    "Invalid business ID.": "رقم النشاط غير صحيح.",
    "Use a three-letter currency code.": "أدخل رمز عملة من ثلاثة أحرف.",
    "Enter valid dates in chronological order.": "أدخل تواريخ صحيحة بترتيب زمني.",
    "Loading records...": "جارٍ تحميل السجلات...",
    "Unable to load records.": "تعذر تحميل السجلات.",
    "No records found.": "لا توجد سجلات.",
    "No matching totals.": "لا توجد إجماليات مطابقة.",
    "Ledger entry": "الحركة المالية",
    "ID": "الرقم",
    "Amount": "المبلغ",
    "Records": "السجلات",
    "Created At": "تاريخ الإنشاء",
    "Available At": "تاريخ الإتاحة",
    "Booking ID": "رقم الحجز",
    "Payment ID": "رقم الدفعة",
    "Refund ID": "رقم الاسترداد",
    "Withdrawal ID": "رقم السحب",
    "Actions": "الإجراءات",
    "View details": "عرض التفاصيل",
    "Close": "إغلاق",
    "Operations Overview": "نظرة عامة على العمليات",
    "Monitor pending administrative work and platform activity.": "متابعة الأعمال الإدارية المعلقة ونشاط المنصة.",
    "YLLA-TASHA ADMIN PORTAL": "بوابة إدارة يلا طشة",
    "Pending Verifications": "طلبات توثيق معلقة",
    "Open Reports": "بلاغات مفتوحة",
    "Pending Advertisements": "إعلانات معلقة",
    "Pending Withdrawals": "سحوبات معلقة",
    "Generated AI Plans": "خطط مولدة",
    "Platform records": "سجلات المنصة",
    "View Records": "عرض السجلات",
    "Loading operations...": "جارٍ تحميل العمليات...",
    "Unable to load operations overview.": "تعذر تحميل نظرة العمليات.",
    "Payments by Currency and Status": "الدفعات حسب العملة والحالة",
    "No payment records.": "لا توجد سجلات دفع.",
    "Completed Booking Value": "قيمة الحجوزات المكتملة",
    "Assessed commissions are not necessarily settled revenue.": "العمولات المحتسبة لا تمثل بالضرورة إيراداً تمت تسويته.",
    "Booking Value": "قيمة الحجز",
    "Assessed Commission": "العمولة المحتسبة",
    "No completed bookings.": "لا توجد حجوزات مكتملة.",
    "View financial ledger": "عرض دفتر الحركات المالية",
    "Paid": "مدفوع",
    "Failed": "فاشل",
    "Refunded": "مسترد",
    "Partially Refunded": "مسترد جزئياً",
    "Cancelled": "ملغى"
};
export const ledgerOptions = {
    status: ["pending","available","reversed"],
    direction: ["credit","debit"],
    scope: ["cash","advertising"],
    transaction_type: ["booking_revenue","commission","refund","withdrawal","withdrawal_reversal","adjustment","advertising_credit"]
};
const labels = {booking_revenue:"Booking revenue",withdrawal_reversal:"Withdrawal reversal",advertising_credit:"Advertising credit"};
export function ledgerLabel(value) {
    return labels[value] ?? (typeof value === "string" && value ? value[0].toUpperCase()+value.slice(1).replaceAll("_"," ") : "—");
}
export function ledgerText(language,text) { return language === "ar" ? ar[text] ?? actionText(language,text) : text; }
function validDay(value) {
    if (!value) return true;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value+"T00:00:00Z");
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0,10) === value;
}
export function ledgerValidation(filters) {
    if (filters.business_id && !/^[1-9]\d{0,17}$/.test(String(filters.business_id).trim())) return "Invalid business ID.";
    if (filters.currency && !/^[A-Z]{3}$/.test(String(filters.currency).trim().toUpperCase())) return "Use a three-letter currency code.";
    if (!validDay(filters.date_from) || !validDay(filters.date_to) || (filters.date_from && filters.date_to && filters.date_from > filters.date_to)) return "Enter valid dates in chronological order.";
    return "";
}
export function ledgerParams(filters,page,size) {
    const params={page,per_page:catalogPageSize(size)};
    for (const [key,options] of Object.entries(ledgerOptions)) if(options.includes(filters[key])) params[key]=filters[key];
    for (const key of ["business_id","currency","date_from","date_to"]) {
        const value=String(filters[key]??"").trim();
        if(value) params[key]=key==="currency"?value.toUpperCase():value;
    }
    return params;
}
export function ledgerScope(record) { return record.transaction_type==="advertising_credit"?"advertising":"cash"; }
