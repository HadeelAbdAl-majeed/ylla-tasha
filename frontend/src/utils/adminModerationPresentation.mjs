import { adminOfferText } from "./adminOfferPresentation.mjs";
import { catalogPageSize } from "./adminCatalogRules.mjs";

const translations = {
    "Reviews Moderation":"مراجعة التقييمات","Reports Management":"إدارة البلاغات",
    "Review customer feedback and manage publication status.":"مراجعة آراء العملاء وإدارة حالة النشر.",
    "Review reported content and record moderation decisions.":"مراجعة المحتوى المبلغ عنه وتسجيل القرارات.",
    "Matching Records":"السجلات المطابقة","Across all matching pages":"عبر جميع الصفحات المطابقة",
    "Records on this page":"السجلات في هذه الصفحة","All Statuses":"جميع الحالات",
    "All Ratings":"جميع التقييمات","All Types":"جميع الأنواع","Search content":"البحث في المحتوى",
    "Customer ID":"رقم العميل","Reporter ID":"رقم المبلّغ","Reported ID":"رقم المحتوى المبلغ عنه",
    "Reported Type":"نوع المحتوى","Business ID":"رقم النشاط","Service ID":"رقم الخدمة",
    "Rating":"التقييم","Comment":"التعليق","Owner Reply":"رد المزود","Replied At":"تاريخ الرد",
    "Booking ID":"رقم الحجز","Reason":"السبب","Description":"الوصف","Reviewer ID":"رقم المشرف",
    "Resolution":"القرار","Resolved At":"تاريخ الإغلاق","Created At":"تاريخ الإنشاء",
    "Published":"منشور","Hidden":"مخفي","Removed":"مزال","Pending":"قيد الانتظار",
    "Reviewing":"قيد المراجعة","Resolved":"تمت المعالجة","Dismissed":"مرفوض",
    "Business":"نشاط","Trip":"طلعة جماعية","Review":"تقييم","User":"مستخدم",
    "Enter a valid positive record ID.":"أدخل رقم سجل موجباً صحيحاً.",
    "Loading records...":"جارٍ تحميل السجلات...","Unable to load records.":"تعذر تحميل السجلات.",
    "No records found.":"لا توجد سجلات مطابقة.","View Details":"عرض التفاصيل","Manage Status":"إدارة الحالة",
    "Administrative decision saved successfully.":"تم حفظ القرار الإداري بنجاح.",
    "Confirm Administrative Action":"تأكيد الإجراء الإداري","Record":"السجل","Current Status":"الحالة الحالية",
    "New Status":"الحالة الجديدة","Select an action":"اختر الإجراء",
    "Removed reviews cannot be restored through the current moderation workflow.":"لا يمكن استعادة التقييمات المزالة ضمن إجراءات المراجعة الحالية.",
    "This closes the report. It does not automatically remove the reported content.":"يؤدي هذا إلى إغلاق البلاغ، ولا يزيل المحتوى المبلغ عنه تلقائياً.",
    "I confirm this administrative decision.":"أؤكد هذا القرار الإداري.",
    "This action is not permitted.":"هذا الإجراء غير مسموح.",
    "Resolution must not exceed 3000 characters.":"يجب ألا يتجاوز القرار 3000 حرف.",
    "A resolution is required.":"يجب كتابة القرار.","Confirmation is required.":"التأكيد مطلوب.",
    "The result could not be verified. Refresh the records.":"تعذر التحقق من النتيجة. حدّث السجلات.",
    "Unable to complete the action.":"تعذر إتمام الإجراء.",
    "Close this dialog and refresh before retrying.":"أغلق النافذة وحدّث السجلات قبل إعادة المحاولة.",
    "Processing...":"جارٍ التنفيذ...","Confirm Action":"تأكيد الإجراء",
    "Cancelling a trip closes the trip and rejects pending participation requests.":"إلغاء الطلعة يغلقها ويرفض طلبات المشاركة المعلقة.",
    "Cancelled":"ملغاة", "Open":"مفتوحة", "Full":"مكتملة العدد", "Completed":"منتهية",
};
export function moderationText(language,text) {
    return language==="ar" ? translations[text]??adminOfferText(language,text) : text;
}
export const moderationStatuses={reviews:["published","hidden","removed"],reports:["pending","reviewing","resolved","dismissed"]};
export const moderationTypes=["business","trip","review","user"];
export const moderationIds={reviews:["business_id","user_id"],reports:["reporter_id","reportable_id"]};
export function moderationFilterError(kind,filters) {
    return moderationIds[kind].some(key=>String(filters[key]??"").trim()&&!/^[1-9]\d{0,17}$/.test(String(filters[key]).trim()))
        ?"Enter a valid positive record ID.":"";
}
export function makeModerationParams(kind,filters,page,perPage) {
    const params={page,per_page:catalogPageSize(perPage)};
    const search=String(filters.search??"").trim();
    if(search&&search.length<=200)params.search=search;
    if(moderationStatuses[kind].includes(filters.status))params.status=filters.status;
    for(const key of moderationIds[kind]){
        const value=String(filters[key]??"").trim();
        if(/^[1-9]\d{0,17}$/.test(value))params[key]=value;
    }
    if(kind==="reviews"&&/^[1-5]$/.test(String(filters.rating)))params.rating=String(filters.rating);
    if(kind==="reports"&&moderationTypes.includes(filters.reportable_type))params.reportable_type=filters.reportable_type;
    return params;
}
