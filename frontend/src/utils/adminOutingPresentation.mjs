import { moderationText } from "./adminModerationPresentation.mjs";
import { catalogPageSize } from "./adminCatalogRules.mjs";

const ar={
    "Trips Management":"إدارة الطلعات الجماعية","AI Plans":"خطط الطلعات",
    "Monitor community trips and cancel eligible trips when necessary.":"متابعة الطلعات الجماعية وإلغاء الطلعات المؤهلة عند الحاجة.",
    "Monitor generated travel plans without exposing private prompts.":"متابعة حالة الخطط دون كشف مدخلات العملاء الخاصة.",
    "Search trip title":"البحث بعنوان الطلعة","Organizer ID":"رقم المنظم","Location ID":"رقم الموقع",
    "Location":"الموقع","Trip":"الطلعة","Starts At":"وقت البداية","Ends At":"وقت النهاية",
    "Maximum Participants":"الحد الأقصى للمشاركين","Accepted Participants":"المشاركون المقبولون","Pending Requests":"الطلبات المعلقة",
    "Estimated Cost":"التكلفة التقديرية","Estimated Total":"المجموع التقديري","Meeting Point":"نقطة اللقاء",
    "All Plan Types":"جميع أنواع الخطط","Plan Type":"نوع الخطة","Budget Challenge":"تحدي الميزانية",
    "Real Time Trip Planner":"مخطط الطلعة","All Languages":"جميع اللغات","Language":"اللغة",
    "En":"الإنجليزية","Ar":"العربية","Pending":"قيد الانتظار","Generated":"تم الإنشاء","Failed":"فشل",
    "Private prompts and plan contents are not available here.":"مدخلات العملاء ومحتوى الخطط الخاص غير متاح هنا.",
    "Cancel Trip":"إلغاء الطلعة","Refresh":"تحديث","All Statuses":"جميع الحالات","Current Page":"الصفحة الحالية",
};
export const outingStatuses={trips:["open","full","completed","cancelled"],"ai-plans":["pending","generated","failed"]};
export const outingIds={trips:["location_id","organizer_id"],"ai-plans":["location_id"]};
export const planTypes=["budget_challenge","real_time_trip_planner"];
export function outingText(language,text){return language==="ar"?ar[text]??moderationText(language,text):text;}
export function outingFilterError(kind,filters){
    return outingIds[kind].some(key=>String(filters[key]??"").trim()&&!/^[1-9]\d{0,17}$/.test(String(filters[key]).trim()))?"Enter a valid positive record ID.":"";
}
export function makeOutingParams(kind,filters,page,perPage){
    const params={page,per_page:catalogPageSize(perPage)};
    if(outingStatuses[kind].includes(filters.status))params.status=filters.status;
    for(const key of outingIds[kind]){
        const value=String(filters[key]??"").trim();
        if(/^[1-9]\d{0,17}$/.test(value))params[key]=value;
    }
    if(kind==="trips"){
        const search=String(filters.search??"").trim();
        if(search&&search.length<=200)params.search=search;
    }else{
        if(planTypes.includes(filters.plan_type))params.plan_type=filters.plan_type;
        if(["en","ar"].includes(filters.language))params.language=filters.language;
    }
    return params;
}
