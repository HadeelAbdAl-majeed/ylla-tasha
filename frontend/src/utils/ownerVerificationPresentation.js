import { canSubmitVerification } from "./ownerVerificationRules.js";
import { formatLabel } from "./verificationRules.js";

const arabic = {
    "Business Verifications": "توثيق المنشآت",
    "Verify your businesses and track verification requests.": "وثّق منشآتك وتابع حالة طلبات التوثيق.",
    "New Request": "طلب جديد",
    "Submit Verification Request": "إرسال طلب توثيق",
    "Submit a valid supporting document. Your request will be reviewed by an administrator.": "أرفق مستنداً صالحاً لدعم طلبك. سيقوم مسؤول المنصة بمراجعته.",
    "Business": "المنشأة",
    "Business *": "المنشأة *",
    "Select Business": "اختر المنشأة",
    "No businesses are eligible for verification.": "لا توجد منشآت مؤهلة للتوثيق حالياً.",
    "Document Type *": "نوع المستند *",
    "Select Document Type": "اختر نوع المستند",
    "Supporting Document *": "المستند الداعم *",
    "PDF, JPG, JPEG or PNG. Maximum 5 MB.": "PDF أو JPG أو JPEG أو PNG، بحد أقصى 5 ميجابايت.",
    "Additional Notes": "ملاحظات إضافية",
    "Cancel": "إلغاء",
    "Submitting...": "جارٍ الإرسال...",
    "Submit Request": "إرسال الطلب",
    "Request ID": "رقم الطلب",
    "Verification Type": "نوع التوثيق",
    "Request Status": "حالة الطلب",
    "Current Business Verification": "حالة توثيق المنشأة الحالية",
    "Notes": "الملاحظات",
    "Rejection Reason": "سبب الرفض",
    "Submitted At": "تاريخ الإرسال",
    "Reviewed At": "تاريخ المراجعة",
    "Verification requests": "طلبات التوثيق",
    "Verification Details": "تفاصيل التوثيق",
    "Review the rejection reason before submitting another verification request.": "راجع سبب الرفض قبل إرسال طلب توثيق جديد.",
    "Supporting Documents": "المستندات الداعمة",
    "No supporting documents found.": "لا توجد مستندات داعمة.",
    "Close": "إغلاق",
    "Total Requests": "إجمالي الطلبات",
    "All business verification requests": "جميع طلبات توثيق المنشآت",
    "Pending Requests": "الطلبات قيد المراجعة",
    "Awaiting admin review": "بانتظار مراجعة المسؤول",
    "Approved Requests": "الطلبات المقبولة",
    "Approved verifications": "طلبات التوثيق المقبولة",
    "Rejected Requests": "الطلبات المرفوضة",
    "Rejected verifications": "طلبات التوثيق المرفوضة",
    "None of your businesses currently require a new verification request.": "لا تحتاج أي من منشآتك إلى طلب توثيق جديد حالياً.",
    "Create a business before submitting a verification request.": "أضف منشأة قبل إرسال طلب توثيق.",
    "Business Verification Status": "حالة توثيق المنشآت",
    "Business Status": "حالة المنشأة",
    "Verification Status": "حالة التوثيق",
    "Eligibility": "الأهلية",
    "Loading businesses...": "جارٍ تحميل المنشآت...",
    "Unable to load businesses.": "تعذر تحميل المنشآت.",
    "No businesses found.": "لا توجد منشآت.",
    "Search requests or businesses...": "ابحث عن الطلبات أو المنشآت...",
    "Search verification requests": "ابحث في طلبات التوثيق",
    "All Businesses": "جميع المنشآت",
    "Verification status": "حالة التوثيق",
    "All Statuses": "جميع الحالات",
    "Reset": "إعادة ضبط",
    "Refresh": "تحديث",
    "Retry": "إعادة المحاولة",
    "ID": "الرقم",
    "Type": "النوع",
    "Documents": "المستندات",
    "Status": "الحالة",
    "Actions": "الإجراءات",
    "Loading verification requests...": "جارٍ تحميل طلبات التوثيق...",
    "Unable to load verification requests.": "تعذر تحميل طلبات التوثيق.",
    "No verification requests found.": "لا توجد طلبات مطابقة.",
    "View Verification": "عرض تفاصيل التوثيق",
    "Previous page": "الصفحة السابقة",
    "Next page": "الصفحة التالية",
    "Select an eligible business.": "اختر منشأة مؤهلة.",
    "Verification request submitted.": "تم إرسال طلب التوثيق.",
    "Select a valid document type.": "اختر نوع مستند صالحاً.",
    "Select a supporting document.": "اختر مستنداً داعماً.",
    "Only PDF, JPG, JPEG and PNG files are allowed.": "الملفات المسموحة هي PDF وJPG وJPEG وPNG فقط.",
    "The selected document is empty or invalid.": "المستند المحدد فارغ أو غير صالح.",
    "The document must not exceed 5 MB.": "يجب ألا يتجاوز المستند 5 ميجابايت.",
    "Notes must not exceed 5000 characters.": "يجب ألا تتجاوز الملاحظات 5000 حرف.",
    "Active": "نشطة",
    "Inactive": "غير نشطة",
    "Draft": "مسودة",
    "Suspended": "موقوفة",
    "Archived": "مؤرشفة",
    "Not Applied": "لم يتم التقديم",
    "Pending": "قيد المراجعة",
    "Approved": "مقبول",
    "Rejected": "مرفوض",
    "Cancelled": "ملغى",
    "Owner": "مالك",
    "Business Registration": "سجل تجاري",
    "Business License": "رخصة منشأة",
    "Other": "أخرى",
    "Ready to submit": "جاهزة للتقديم",
    "Ready to resubmit": "جاهزة لإعادة التقديم",
    "Under admin review": "قيد مراجعة المسؤول",
    "Already verified": "موثّقة بالفعل",
    "Business suspended or archived": "المنشأة موقوفة أو مؤرشفة",
    "Verification suspended": "التوثيق موقوف",
    "Not eligible": "غير مؤهلة",
    "Resubmit Request": "إعادة التقديم",
    "View requests": "عرض الطلبات",
    "Previous rejection reason": "سبب الرفض السابق",
    "Your document is uploaded privately for verification review.": "يُرفع مستندك بشكل خاص لمراجعته ضمن طلب التوثيق.",
    "Create Business": "إضافة منشأة",
    "Loading...": "جارٍ التحميل...",
    "Unable to load": "تعذر التحميل",
    "All requests": "جميع الطلبات",
    "This request is under review.": "هذا الطلب قيد المراجعة.",
    "This request has been approved.": "تم قبول هذا الطلب.",
    "This request was cancelled.": "تم إلغاء هذا الطلب.",
    "Refreshed eligibility is required before submitting.": "يجب تحديث حالة الأهلية قبل الإرسال."
};

export function verificationText(ar, value) {
    return ar && Object.hasOwn(arabic, value) ? arabic[value] : value;
}

export function verificationLabel(value, ar) {
    return verificationText(ar, formatLabel(value));
}

export function verificationBusinessName(business, ar) {
    return (ar ? business?.name_ar || business?.name_en : business?.name_en || business?.name_ar) || "—";
}

export function verificationDate(value, ar) {
    if (!value) return "—";
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "—";
    return new Intl.DateTimeFormat(ar ? "ar-JO" : "en-GB", {
        timeZone: "Asia/Amman", dateStyle: "medium", timeStyle: "short",
    }).format(date);
}

export function verificationEligibility(business) {
    if (!business) return "Not eligible";
    if (["suspended", "archived"].includes(business.status)) return "Business suspended or archived";
    if (canSubmitVerification(business))
        return business.verification_status === "rejected" ? "Ready to resubmit" : "Ready to submit";
    switch (business.verification_status) {
        case "pending": return "Under admin review";
        case "approved": return "Already verified";
        case "suspended": return "Verification suspended";
        default: return "Not eligible";
    }
}

export function latestRejection(records, business) {
    if (!business || business.verification_status !== "rejected" || !canSubmitVerification(business)) return null;
    return records.reduce((latest, item) => {
        if (String(item.business_id) !== String(business.id) || item.status !== "rejected") return latest;
        return !latest || Number(item.id) > Number(latest.id) ? item : latest;
    }, null);
}
