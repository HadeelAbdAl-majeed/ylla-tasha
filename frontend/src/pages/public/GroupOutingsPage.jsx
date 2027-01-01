// YLLA_GOVERNORATES_ONLY_V1
import ReportButton from "../../components/public/reports/ReportButton";
import { useRef,useState } from "react";
import { Link,Navigate,useLocation,useNavigate,useOutletContext,useParams } from "react-router-dom";
import { ArrowRight,MapPin } from "lucide-react";
import useAuth from "../../hooks/useAuth";
import useTripData from "../../hooks/useTripData";
import useExperienceFavorites from "../../hooks/useExperienceFavorites";
import { canAccessPortal } from "../../utils/authRules";
import { customerAuthPath } from "../../utils/customerAuthRules.mjs";
import { homeLocationLabels, governorateLocations, governorateLocationId } from "../../utils/homeThemeRules.mjs";
import { tripId,tripDateInput,tripPayload } from "../../utils/tripRules.mjs";
import { mutateTrip } from "../../services/tripsService";
import FavoriteButton from "../../components/public/favorites/FavoriteButton";
import { TripBadge,TripDate,TripPrice,TripCapacity,TripLoad } from "../../components/public/trips/TripUI";
import GoWithMeBrowse from "../../components/public/trips/GoWithMeBrowse";
import { participationPreferences, hasPreferences, preferenceLabels, audiences } from "../../utils/goWithMeRules.mjs";
import groupHeroPhoto from "../../assets/group-outings-hero.webp";
import "../../styles/public/pages/group-outings.css";
import "../../styles/public/pages/go-with-me.css";

const nameFor=(item,ar)=>ar?item?.name_ar||item?.name_en:item?.name_en||item?.name_ar;
function LocationSelect({options,ar,value,onChange,required=false}) {
    const governorates=governorateLocations(options);
    const labels=homeLocationLabels(governorates,ar?"ar":"en");
    return <select value={governorateLocationId(options,value)} required={required} onChange={onChange}><option value="">{required?ar?"اختر المنطقة":"Choose location":ar?"كل الأردن":"Anywhere in Jordan"}</option>
        {governorates.map(item=><option key={item.id} value={item.id}>{labels.get(String(item.id))||nameFor(item,ar)}</option>)}</select>;
}
function BrowseHero({ar}) {
    return <section className="yt-group-hero" aria-labelledby="yt-group-title">
        <img className="yt-group-hero-photo" src={groupHeroPhoto} alt="" fetchPriority="high" decoding="async"/>
        <div className="yt-group-hero-content">
            <div className="yt-group-hero-copy">
                <h1 id="yt-group-title">{ar?<>يلا <span>مع بعض.</span></>:<>Better <span>together.</span></>}</h1>
                <p>{ar?"تعرف على ناس بيحبوا نفس الطشات. انضم لطلعة أو نظم وحدة من عندك.":"Meet people who love the same things you do. Join a local outing or start one of your own."}</p>
                <div className="yt-trip-actions">
                    <Link className="yt-trip-button gold" to="/outings/new">{ar?"＋ أنشئ طلعة":"＋ Post a trip"}</Link>
                    <Link className="yt-trip-button light" to="/account/outings">{ar?"طلعاتي":"My outings"} <ArrowRight size={18} aria-hidden="true"/></Link>
                </div>
            </div>
        </div>
    </section>;
}
function Detail({id,language,customer,guest}) {
    const ar=language==="ar", state=useTripData("detail",{id,customer});
    const favorite=useExperienceFavorites([id],"trip");
    const [message,setMessage]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false),[confirm,setConfirm]=useState(false),[preferencesConfirmed,setPreferencesConfirmed]=useState(false);
    const lock=useRef(false),location=useLocation();
    async function act(action){
        if(lock.current)return;lock.current=true;setBusy(true);setNotice("");
        try{await mutateTrip(action,id,action==="join"?{message:message.trim(),...(preferencesConfirmed?{preferences_confirmed:true}:{})}:{});setNotice(action==="join"?ar?"تم إرسال طلب الانضمام. بانتظار موافقة المنظم.":"Join request sent. Awaiting organizer approval.":ar?"تم سحب الطلب.":"Request withdrawn.");setConfirm(false);}
        catch(err){setNotice(err?.response?.status===422?(ar?"تأكد من ملاءمة شروط المشاركة لملفك الشخصي.":"Check that you meet the participation preferences."):ar?"تعذر تأكيد العملية. تحقق من الحالة وحاول مجدداً.":"Unable to confirm the change. Check the status and try again.");}
        finally{lock.current=false;setBusy(false);state.refresh();}
    }
    if(!state.data)return <TripLoad state={state} ar={ar}/>;
    const t=state.data,organizer=t.organizer?.first_name||"";
    return <>
        <header className="yt-trip-detail-head"><div><TripBadge status={t.status} ar={ar}/><h1>{t.title}</h1><p><MapPin size={17} aria-hidden="true"/>{nameFor(t.location,ar)} · <TripDate value={t.starts_at} ar={ar}/></p></div>
            {(!customer||t.can_save)&&<FavoriteButton favorite={favorite} id={id} name={t.title} language={language} withLabel/>}</header>
        <div className="yt-trip-detail-layout"><div className="yt-trip-panel"><h2>{ar?"عن الطلعة":"About this outing"}</h2><p className="yt-trip-description">{t.description}</p>
            <div className="yt-trip-facts"><div><small>{ar?"البداية · توقيت الأردن":"Starts · Jordan time"}</small><b><TripDate value={t.starts_at} ar={ar}/></b></div><div><small>{ar?"النهاية · توقيت الأردن":"Ends · Jordan time"}</small><b><TripDate value={t.ends_at} ar={ar}/></b></div>
                <div><small>{ar?"نقطة اللقاء":"Meeting point"}</small><b>{t.meeting_point}</b></div><div><small>{ar?"المشاركون المقبولون":"Accepted participants"}</small><b>{Number(t.max_participants)-Number(t.remaining_seats)} / {t.max_participants}</b></div></div>
            <h2>{ar?"منظم الطلعة":"Meet the organizer"}</h2><p>{organizer||"—"}</p>
            {!t.is_organizer && <ReportButton ar={ar} type="user" id={t.organizer?.id} name={organizer} label={ar?"الإبلاغ عن المنظم":"Report organizer"}/>}
            <h2>{ar?"قبل الانضمام":"Before you join"}</h2><div className="gwm-chips">{preferenceLabels(t,ar).map(label=><span key={label}>{label}</span>)}</div><p>{ar?"التقوا في مكان عام، ولا تشاركوا معلومات شخصية دون حاجة. طلب الانضمام لا يؤكد مقعدك حتى الموافقة عليه.":"Meet in public and share personal details only when appropriate. Your spot is not confirmed until the organizer accepts your request."}</p>{(!customer || t.can_save) && !t.is_organizer && <ReportButton ar={ar} type="trip" id={id} name={t.title}/>}</div>
            <aside className="yt-trip-panel yt-trip-join"><h2>{ar?"انضم للطلعة":"Join this outing"}</h2><TripPrice trip={t} ar={ar}/><TripCapacity trip={t} ar={ar}/><p className="yt-trip-note">{ar?"تكلفة تقديرية فقط، لا يتم تحصيل دفعات.":"Estimated cost only. No payment is collected."}</p>
            {notice&&<p role="status" className="yt-trip-notice">{notice}</p>}
            {t.is_organizer?<Link className="yt-trip-button" to={`/account/outings/${id}`}>{ar?"إدارة طلبات الانضمام":"Manage join requests"}{Number(t.pending_requests_count)>0? " ("+t.pending_requests_count+")":""}</Link>
                :t.participation_status?<>{t.status==="cancelled"&&<p className="yt-trip-notice">{ar?"ألغيت الطلعة. حالة الطلب أدناه للسجل فقط.":"This outing was cancelled. The request status below is historical."}</p>}<TripBadge status={t.participation_status} ar={ar}/><p>{t.participation_status==="pending"?(ar?"مقعدك غير مؤكد حتى يقبل المنظم طلبك.":"Your spot is not confirmed until the organizer accepts."):t.participation_status==="accepted"?(ar?"تم قبول طلبك.":"Your request has been accepted."):t.participation_status==="rejected"?(ar?"رفض المنظم طلب الانضمام.":"The organizer declined your request."):""}</p><Link className="yt-trip-button outline compact" to="/account/outings?tab=joined">{ar?"تابع طلباتي":"Track my requests"}</Link>{t.can_withdraw&&(confirm?<div className="yt-trip-confirm"><p>{ar?"هل تريد سحب طلبك وتحرير المقعد إن كان مقبولاً؟":"Withdraw your request and release your spot if accepted?"}</p><button className="yt-trip-button" disabled={busy} onClick={()=>act("withdraw")}>{ar?"تأكيد السحب":"Confirm withdrawal"}</button><button className="yt-trip-button outline" disabled={busy} onClick={()=>setConfirm(false)}>{ar?"رجوع":"Keep request"}</button></div>:<button className="yt-trip-button outline" disabled={busy} onClick={()=>setConfirm(true)}>{ar?"سحب الطلب":"Withdraw request"}</button>)}</>
                :t.can_join?<form onSubmit={e=>{e.preventDefault();act("join");}}><label>{ar?"رسالة للمنظم (اختياري)":"Message to organizer (optional)"}<textarea maxLength={1000} rows={3} value={message} onChange={e=>setMessage(e.target.value)}/></label>
                    {hasPreferences(t)&&<label className="gwm-confirm"><input type="checkbox" required checked={preferencesConfirmed} onChange={e=>setPreferencesConfirmed(e.target.checked)}/>{ar?"أؤكد أنني أستوفي تفضيلات المشاركة المعلنة.":"I confirm that I meet the stated participation preferences."}</label>}<button type="submit" disabled={busy||!!hasPreferences(t)&&!preferencesConfirmed} className="yt-trip-button">{ar?"طلب الانضمام":"Request to join"} <ArrowRight size={16} aria-hidden="true"/></button></form>
                :guest?<Link className="yt-trip-button" to={customerAuthPath("login",location.pathname+location.search)}>{ar?"سجل الدخول للانضمام":"Sign in to join"}</Link>
                :<p>{ar?"لا يمكن تقديم طلبات جديدة الآن.":"No new requests can be submitted."}</p>}
            </aside></div>
    </>;
}
function TripForm({language,trip=null,embedded=false}) {
    const ar=language==="ar", options=useTripData("options"),navigate=useNavigate();
    const [form,setForm]=useState(()=>({title:trip?.title||"",description:trip?.description||"",meeting_point:trip?.meeting_point||"",
        location_id:String(trip?.location_id||""),category_id:String(trip?.category_id||""),starts_at:tripDateInput(trip?.starts_at),ends_at:tripDateInput(trip?.ends_at),
        max_participants:String(trip?.max_participants||6),estimated_cost:String(trip?.estimated_cost??"0"),audience:trip?.audience||"anyone",min_age:String(trip?.min_age??""),max_age:String(trip?.max_age??""),cost_basis:trip?.cost_basis||"estimate"}));
    const [busy,setBusy]=useState(false),[error,setError]=useState("");const lock=useRef(false);
    const field=(key)=>({value:form[key],onChange:e=>setForm(previous=>({...previous,[key]:e.target.value}))});
    async function submit(e){
        e.preventDefault();if(lock.current)return;setError("");
        let payload;try{payload={...tripPayload(form,new Date()),...participationPreferences(form)};}catch(err){setError(err.message==="date"?ar?"اختر موعداً مستقبلياً صحيحاً ونهاية بعد البداية.":"Choose a valid future start and an end after the start.":ar?"تحقق من الحقول المطلوبة والسعة والتكلفة.":"Check the required fields, capacity and estimated cost.");return;}
        lock.current=true;setBusy(true);
        try{const result=await mutateTrip(trip?"edit":"create",trip?.id,payload);if(!tripId(result?.id))throw new Error("Invalid result");navigate(`/account/outings/${result.id}`,{replace:true});}
        catch(err){setError(err?.response?.status===409?ar?"لم يعد التعديل متاحاً.":"This outing can no longer be edited.":ar?"تعذر تأكيد الحفظ. راجع طلعاتي قبل إعادة المحاولة.":"Unable to confirm saving. Check My outings before retrying.");}
        finally{lock.current=false;setBusy(false);}
    }
    if(!options.data)return <TripLoad state={options} ar={ar}/>;
    return <div className="yt-trip-form-layout">{!embedded&&<header className="yt-trip-section-title"><div><h1>{trip?ar?"تعديل الطلعة":"Edit outing":ar?"أنشئ طلعة جماعية":"Create a group outing"}</h1><p>{ar?"شارك فكرتك ووافق على طلبات الانضمام.":"Share your plan and approve people who request to join."}</p></div></header>}
        <form onSubmit={submit}><section className="yt-trip-panel"><h2>{ar?"شو على بالك؟":"What do you have in mind?"}</h2><div className="yt-trip-form-grid">
            <label className="wide">{ar?"اسم الطلعة":"Outing title"}<input required maxLength={200} {...field("title")}/></label>
            <label>{ar?"التصنيف (اختياري)":"Category (optional)"}<select {...field("category_id")}><option value="">{ar?"اختر تصنيفاً":"Choose category"}</option>{options.data.categories.map(c=><option key={c.id} value={c.id}>{nameFor(c,ar)}</option>)}</select></label>
            <label>{ar?"المنطقة":"Location"}<LocationSelect options={options.data.locations} ar={ar} required {...field("location_id")}/></label>
            <label className="wide">{ar?"الوصف":"Description"}<textarea required rows={4} maxLength={5000} {...field("description")}/></label>
            <label className="wide">{ar?"نقطة اللقاء":"Meeting point"}<input required maxLength={255} {...field("meeting_point")}/><small>{ar?"اختر نقطة لقاء عامة وواضحة، وليس عنوان منزل خاص.":"Choose a clear public meeting point, not a private home address."}</small></label></div></section>
            <section className="yt-trip-panel"><h2>{ar?"الموعد وعدد المشاركين":"When and how many people?"}</h2><div className="yt-trip-form-grid">
                <label>{ar?"البداية · توقيت الأردن":"Starts at · Jordan time"}<input type="datetime-local" required {...field("starts_at")}/></label>
                <label>{ar?"النهاية · توقيت الأردن":"Ends at · Jordan time"}<input type="datetime-local" required {...field("ends_at")}/></label>
                <label>{ar?"سعة المشاركين":"Participant capacity"}<input type="number" min={1} max={100} step={1} required {...field("max_participants")}/><small>{ar?"عدد المشاركين بدون المنظم.":"Participants excluding the organizer."}</small></label>
                <label>{ar?"التكلفة التقديرية (د.أ)":"Estimated cost (JOD)"}<input type="number" min={0} max={999999999.999} step="0.001" required {...field("estimated_cost")}/><small>{ar?"تقدير فقط، لا يتم تحصيل الدفعات.":"Estimate only, not a payment."}</small></label>
                <label>{ar?"طريقة تقدير التكلفة":"Cost basis"}<select {...field("cost_basis")}><option value="estimate">{ar?"تقدير عام":"General estimate"}</option><option value="per_person">{ar?"لكل شخص":"Per person"}</option><option value="shared_total">{ar?"إجمالي مشترك":"Shared group total"}</option></select></label></div>
                <h2>{ar?"تفضيلات المشاركة":"Participation preferences"}</h2>
                <div className="yt-trip-form-grid"><label className="wide">{ar?"من يمكنه الانضمام؟":"Who can join?"}<select {...field("audience")}>{audiences.map((a,i)=><option key={a} value={a}>{(ar?["الجميع","للنساء فقط","للرجال فقط","للعائلات"]:["Anyone","Women only","Men only","Families"])[i]}</option>)}</select></label>
                <label>{ar?"أقل عمر (اختياري)":"Minimum age (optional)"}<input type="number" min="18" max="99" {...field("min_age")}/></label>
                <label>{ar?"أعلى عمر (اختياري)":"Maximum age (optional)"}<input type="number" min="18" max="99" {...field("max_age")}/></label>
                <small className="wide">{ar?"تفضيلات يصرح بها المشارك وليست تحققاً من الهوية.":"Participants self-declare these preferences; this is not identity verification."}</small></div>
                {error&&<p role="alert" className="yt-trip-notice error">{error}</p>}<div className="yt-trip-actions end"><Link className="yt-trip-button outline" to={trip?`/account/outings/${trip.id}`:"/account/outings"}>{ar?"إلغاء":"Cancel"}</Link>
                <button type="submit" className="yt-trip-button" disabled={busy}>{busy?ar?"جاري الحفظ…":"Saving…":trip?ar?"حفظ التعديلات":"Save changes":ar?"نشر الطلعة":"Publish outing"}</button></div></section></form></div>;
}
function Edit({id,language}) {
    const state=useTripData("detail",{id,customer:true}),ar=language==="ar";
    if(!state.data)return <TripLoad state={state} ar={ar}/>;
    return state.data.can_edit?<TripForm trip={state.data} language={language}/>:<div className="yt-trip-empty"><p>{ar?"التعديل غير متاح لهذه الطلعة.":"Editing is unavailable for this outing."}</p><Link className="yt-trip-button outline" to="/account/outings">{ar?"طلعاتي":"My outings"}</Link></div>;
}
export default function GroupOutingsPage({mode="browse"}) {
    const {language}=useOutletContext(),ar=language==="ar",{id}=useParams();
    const {user,loading}=useAuth(),location=useLocation(),customer=canAccessPortal(user,"customer");
    if(mode!=="browse"&&loading)return <div className="yt-trip-wrap"><TripLoad state={{status:"loading"}} ar={ar}/></div>;
    if(["create","edit"].includes(mode)&&!user)return <Navigate replace to={customerAuthPath("login",location.pathname+location.search)}/>;
    if(["create","edit"].includes(mode)&&!customer)return <div className="yt-trip-wrap"><div className="yt-trip-empty">{ar?"هذه الصفحة لحسابات العملاء فقط.":"This page is for customer accounts only."}</div></div>;
    if (mode==="browse" && new URLSearchParams(location.search).get("view")==="hosts") return <Navigate replace to="/go-with-me"/>;
    if(mode==="browse")return <>
        <BrowseHero ar={ar}/>
        <div className="yt-trip-wrap yt-group-results"><GoWithMeBrowse language={language} postForm={loading? <TripLoad state={{status:"loading"}} ar={ar}/>:customer?<TripForm key={user.id} language={language} embedded/>:<Link className="yt-trip-button" to={user?"/outings/new":customerAuthPath("login","/outings/new")}>{ar?"ابدأ نشر طلعتك":"Start posting your trip"}</Link>}/></div>
    </>;
    return <div className="yt-trip-wrap"><nav className="yt-trip-crumb" aria-label={ar?"مسار التنقل":"Breadcrumb"}><Link to="/">{ar?"الرئيسية":"Home"}</Link><span>›</span><Link to="/outings">{ar?"طشة":"Tasha"}</Link></nav>
        {mode==="create"?<TripForm key={user?.id} language={language}/>:!tripId(id)?<div className="yt-trip-empty">{ar?"الطلعة غير متاحة":"Outing unavailable"}</div>:mode==="edit"?<Edit key={`${user?.id}:${id}`} id={id} language={language}/>:<Detail key={`${id}:${user?.id||"guest"}`} id={id} language={language} customer={customer} guest={!user}/>}</div>;
}
