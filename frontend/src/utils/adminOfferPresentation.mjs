import { bookingText } from "./adminBookingPresentation.mjs";
import { catalogPageSize } from "./adminCatalogRules.mjs";
const labels = {
  "Offers Management": "إدارة العروض",
  "Monitor offer terms, periods and usage limits.": "متابعة شروط العروض وفترات صلاحيتها وحدود استخدامها.",
  "Offer Details": "تفاصيل العرض",
  "Offer": "العرض",
  "Offer Type": "نوع العرض",
  "Discount Type": "نوع الخصم",
  "Discount": "الخصم",
  "Percentage": "نسبة مئوية",
  "Fixed Amount": "مبلغ ثابت",
  "English Title": "العنوان بالإنجليزية",
  "Arabic Title": "العنوان بالعربية",
  "Minimum Quantity": "الحد الأدنى للكمية",
  "Usage Limit": "حد الاستخدام",
  "Used Bookings": "الحجوزات المحتسبة",
  "Remaining Uses": "الاستخدامات المتبقية",
  "Unlimited": "غير محدود",
  "Period": "الفترة الزمنية",
  "Upcoming": "لم يبدأ",
  "Current": "ساري زمنياً",
  "Ended": "انتهت الفترة",
  "All Periods": "جميع الفترات",
  "All Offer Types": "جميع أنواع العروض",
  "All Discount Types": "جميع أنواع الخصم",
  "Last Minute": "اللحظة الأخيرة",
  "Weekday": "أيام الأسبوع",
  "Group": "جماعي",
  "Seasonal": "موسمي",
  "Family": "عائلي",
  "Early Bird": "حجز مبكر",
  "Limited": "محدود",
  "Bundle": "باقة",
  "Search offer or business": "البحث عن العرض أو النشاط",
  "Search offer or business...": "ابحث عن العرض أو النشاط...",
  "Business ID": "رقم النشاط",
  "Enter a positive business ID.": "أدخل رقم نشاط موجباً.",
  "Offer status": "حالة العرض",
  "All eligible services": "جميع الخدمات المؤهلة",
  "Matching Offers": "العروض المطابقة",
  "Matching offers across all pages": "العروض المطابقة عبر كل الصفحات",
  "Offers on this page": "العروض في هذه الصفحة",
  "Loading offers...": "جارٍ تحميل العروض...",
  "Unable to load offers.": "تعذر تحميل العروض.",
  "No offers found.": "لا توجد عروض.",
  "View Offer": "عرض العرض",
  "Validity and usage are snapshots; checkout confirms actual eligibility.": "فترة الصلاحية والاستخدام لقطة لحظية؛ يتم التحقق من الأهلية الفعلية عند الحجز.",
  "Usage counts bookings, not guest quantities.": "يحتسب الاستخدام عدد الحجوزات، وليس عدد الأشخاص.",
  "Exhausted": "نفد حد الاستخدام",
  "Recorded Status": "الحالة المسجّلة",
  "All Statuses": "جميع الحالات"
};
export const adminOfferTypes = ["last_minute","weekday","group","seasonal","family","early_bird","limited","bundle"];
export const adminOfferStatuses = ["draft","active","inactive","expired"];
export const adminDiscountTypes = ["percentage","fixed_amount"];
export const adminOfferPeriods = ["upcoming","current","ended"];
export function adminOfferText(language,value) {
    return language === "ar" && Object.hasOwn(labels,value) ? labels[value] : bookingText(language,value);
}
export function adminOfferName(offer,language) {
    return (language === "ar" ? offer?.title_ar || offer?.title_en : offer?.title_en || offer?.title_ar) || "—";
}
export function offerFilterError(filters) {
    const business=String(filters.business_id??"").trim();
    return business && !/^[1-9]\d{0,17}$/.test(business) ? "Enter a positive business ID." : "";
}
export function makeAdminOfferParams(filters,page,perPage) {
    const params={page,per_page:catalogPageSize(perPage)};
    for(const key of ["search","business_id","status","offer_type","discount_type","period"]) {
        const value=String(filters[key]??"").trim();
        if(value)params[key]=value;
    }
    return params;
}
export function offerUsage(offer) {
    const used=offer?.used_count;
    const remaining=offer?.remaining_uses;
    const limit=offer?.usage_limit;
    const known=Number.isInteger(used)&&used>=0;
    const unlimited=limit===null;
    return {
        used:known?used:null,
        limit:Number.isInteger(limit)&&limit>=0?limit:null,
        remaining:!unlimited&&Number.isInteger(remaining)&&remaining>=0?remaining:null,
        unlimited,
        exhausted:!unlimited&&Number.isInteger(remaining)&&remaining===0,
    };
}
