import { catalogText } from "./adminCatalogRules.mjs";
import { listingText } from "./adminListingsRules.mjs";
import { ledgerText } from "./adminLedgerPresentation.mjs";
// Extra UI strings used by the older owner catalog screens and shared shell.
const extra = {
 "ID":"الرقم","Actions":"الإجراءات","View details":"عرض التفاصيل","Error":"خطأ","Success":"نجاح",
 "Something went wrong. Please try again.":"حدث خطأ. يرجى المحاولة مرة أخرى.",
 "Enter both coordinates or leave both blank.":"أدخل الإحداثيين أو اتركهما فارغين.",
 "Save changes?":"حفظ التغييرات؟","Are you sure you want to update this business?":"هل تريد تحديث هذه المنشأة؟",
 "Are you sure you want to update this service?":"هل تريد تحديث هذه الخدمة؟","Yes, Save Changes":"نعم، احفظ التغييرات",
 "Cancel":"إلغاء","Edit Business":"تعديل المنشأة","Add Business":"إضافة منشأة",
 "Verified identity and location require admin review to change.":"يتطلب تغيير الهوية والموقع بعد التحقق مراجعة الإدارة.",
 "New businesses start as drafts before verification and publication.":"تبدأ المنشآت الجديدة كمسودات قبل التحقق والنشر.",
 "Basic Information":"المعلومات الأساسية","English Name":"الاسم بالإنجليزية","Arabic Name":"الاسم بالعربية",
 "Governorate":"المحافظة","Select Governorate":"اختر المحافظة","Category":"التصنيف","Select Category":"اختر التصنيف","Location":"المحافظة","Select Location":"اختر المحافظة",
 "English Description":"الوصف بالإنجليزية","Arabic Description":"الوصف بالعربية","Contact Information":"معلومات الاتصال",
 "Phone":"الهاتف","Email":"البريد الإلكتروني","English Address":"العنوان بالإنجليزية","Arabic Address":"العنوان بالعربية",
 "Geographic Coordinates":"الإحداثيات الجغرافية","Latitude":"خط العرض","Longitude":"خط الطول",
 "Save Changes":"حفظ التغييرات","Save Business":"حفظ المنشأة","Slug":"الرابط المختصر","Type":"النوع",
 "Status":"الحالة","Verification":"التحقق","Services":"الخدمات","Created At":"تاريخ الإنشاء","Updated At":"تاريخ التحديث",
 "Business Details":"تفاصيل المنشأة","Close":"إغلاق","Delete Business?":"حذف المنشأة؟",
 "Are you sure you want to delete this business?":"هل أنت متأكد من حذف هذه المنشأة؟","Yes, Delete":"نعم، احذف",
 "Activate Business?":"تفعيل المنشأة؟","Hide Business?":"إخفاء المنشأة؟","Confirm the business status change.":"أكد تغيير حالة المنشأة.",
 "Confirm":"تأكيد","Total Businesses":"إجمالي المنشآت","Registered businesses":"المنشآت المسجلة",
 "Active Businesses":"المنشآت النشطة","Active business listings":"المنشآت النشطة المعروضة","Verified Businesses":"المنشآت الموثقة",
 "Approved verifications":"طلبات التحقق المعتمدة","Pending Verification":"بانتظار التحقق","Awaiting verification":"بانتظار التحقق",
 "All Statuses":"جميع الحالات","All Verification Statuses":"جميع حالات التحقق","My Businesses":"منشآتي",
 "Manage your businesses, their information and verification status.":"أدر منشآتك وبياناتها وحالة التحقق منها.",
 "Search businesses...":"ابحث عن منشأة...","Search businesses":"البحث عن المنشآت","Reset":"إعادة تعيين","Retry":"إعادة المحاولة",
 "Business":"المنشأة","Loading businesses...":"جارٍ تحميل المنشآت...","Unable to load businesses.":"تعذر تحميل المنشآت.",
 "No businesses found.":"لم يتم العثور على منشآت.","View Business":"عرض المنشأة","Delete Business":"حذف المنشأة",
 "Hide Business":"إخفاء المنشأة","Activate Business":"تفعيل المنشأة","Showing":"عرض","of":"من","businesses":"منشآت",
 "Previous page":"الصفحة السابقة","Next page":"الصفحة التالية",
 "Bookable":"قابل للحجز","Not Bookable":"غير قابل للحجز","Edit Service":"تعديل الخدمة","Add Service":"إضافة خدمة",
 "Choose the pricing unit and booking requirements carefully. Prices are in JOD per selected unit.":"اختر وحدة التسعير ومتطلبات الحجز بعناية. الأسعار بالدينار الأردني حسب الوحدة المختارة.",
 "Select Business":"اختر المنشأة","No Category":"بدون تصنيف","Service Type":"نوع الخدمة","Pricing & Payment":"التسعير والدفع",
 "Price (JOD)":"السعر (د.أ)","Pricing Unit":"وحدة التسعير","Payment Type":"نوع الدفع","Deposit Amount (JOD)":"العربون (د.أ)",
 "Booking Settings":"إعدادات الحجز","Duration (Minutes)":"المدة (دقيقة)","Capacity":"السعة",
 "Minimum Notice (Minutes)":"مهلة الحجز (دقيقة)","Environment":"البيئة","Booking Availability":"إمكانية الحجز",
 "Save Service":"حفظ الخدمة","Price":"السعر","Deposit":"العربون","Yes":"نعم","No":"لا","Service Details":"تفاصيل الخدمة",
 "Delete Service?":"حذف الخدمة؟","Are you sure you want to delete this service?":"هل أنت متأكد من حذف الخدمة؟",
 "Total Services":"إجمالي الخدمات","All your business services":"جميع خدمات منشآتك","Active Services":"الخدمات النشطة",
 "Active service listings":"الخدمات النشطة المعروضة","Bookable Services":"الخدمات القابلة للحجز","Booking-enabled services":"الخدمات المتاحة للحجز",
 "Inactive Services":"الخدمات غير النشطة","Inactive service listings":"الخدمات غير النشطة المعروضة",
 "All Businesses":"جميع المنشآت","All Categories":"جميع التصنيفات","All Types":"جميع الأنواع","All Payment Types":"جميع أنواع الدفع",
 "All Booking Settings":"جميع إعدادات الحجز","My Services & Experiences":"خدماتي وتجربتي",
 "Manage your business services, pricing and booking settings.":"أدر خدمات منشآتك وأسعارها وإعدادات الحجز.",
 "Search services...":"ابحث عن خدمة...","Search services":"البحث عن الخدمات","Min Price":"أدنى سعر","Max Price":"أعلى سعر",
 "Service":"الخدمة","Payment":"الدفع","Please correct the price filters.":"يرجى تصحيح فلاتر الأسعار.",
 "Loading services...":"جارٍ تحميل الخدمات...","Unable to load services.":"تعذر تحميل الخدمات.","No services found.":"لا توجد خدمات.",
 "No category":"بدون تصنيف","View Service":"عرض الخدمة","Delete Service":"حذف الخدمة","services":"خدمات",
 "Unable to load records.":"تعذر تحميل السجلات.","YLLA-TASHA ADMIN PORTAL":"بوابة إدارة يلا طشة",
 "Matching Records":"السجلات المطابقة","Across all matching pages":"عبر جميع الصفحات المطابقة",
 "Current Page Records":"سجلات الصفحة الحالية","Records on this page":"السجلات في هذه الصفحة","Record Filters":"فلترة السجلات",
 "All":"الكل","Refresh":"تحديث","Enter a valid positive record ID.":"أدخل رقم سجل صحيحاً وموجباً.",
 "Correct the filters.":"صحح الفلاتر.","Loading records...":"جارٍ تحميل السجلات...","No records found.":"لا توجد سجلات.",
 "Manage Status":"إدارة الحالة","Administrative decision saved successfully.":"تم حفظ القرار الإداري بنجاح.",
 "The result could not be verified. Refresh the records.":"تعذر التأكد من النتيجة. حدّث السجلات.",
 "Unable to complete the action.":"تعذر إكمال الإجراء.","Confirm Administrative Action":"تأكيد الإجراء الإداري",
 "Record":"السجل","Current Status":"الحالة الحالية","New Status":"الحالة الجديدة","Select an action":"اختر إجراءً",
 "Resolution":"القرار","Removed reviews cannot be restored through the current moderation workflow.":"لا يمكن استعادة التقييمات المحذوفة عبر آلية الإشراف الحالية.",
 "Cancelling a trip closes the trip and rejects pending participation requests.":"إلغاء الطشة يغلقها ويرفض طلبات المشاركة المعلقة.",
 "This closes the report. It does not automatically remove the reported content.":"يؤدي ذلك إلى إغلاق البلاغ دون حذف المحتوى المبلّغ عنه تلقائياً.",
 "I confirm this administrative decision.":"أؤكد هذا القرار الإداري.","Close this dialog and refresh before retrying.":"أغلق النافذة وحدّث الصفحة قبل إعادة المحاولة.",
 "Confirm Action":"تأكيد الإجراء","Active":"نشط","Inactive":"غير نشط","Draft":"مسودة","Pending":"قيد الانتظار",
 "Approved":"معتمد","Rejected":"مرفوض","Not Applied":"لم يتقدم","Suspended":"موقوف","Commercial":"تجاري","Public Place":"مكان عام",
 "Per Person":"للشخص","Per Group":"للمجموعة","Per Night":"لليلة","Indoor":"داخلي","Outdoor":"خارجي","Mixed":"مختلط",
 "Free Reservation":"حجز مجاني","Full Payment":"دفع كامل","Deposit Payment":"دفع عربون",
 "All rights reserved.":"جميع الحقوق محفوظة.","Administration Portal":"بوابة الإدارة","Business Owner Portal":"بوابة مالك المنشأة"
};
export function dashboardText(language,value){
    if(language!=="ar"||typeof value!=="string")return value;
    if(Object.hasOwn(extra,value))return extra[value];
    for(const translate of [catalogText,listingText,ledgerText]){
        const result=translate(language,value);
        if(result!==value)return result;
    }
    return value;
}
