// YLLA_GOVERNORATES_ONLY_V1
import { useEffect, useRef, useState } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import { ArrowRight, BadgeCheck, CalendarDays, Compass, Languages, MapPin, Users, Clock, ShieldCheck } from "lucide-react";
import useAuth from "../../hooks/useAuth";
import useTripData from "../../hooks/useTripData";
import { canAccessPortal } from "../../utils/authRules";
import { customerAuthPath } from "../../utils/customerAuthRules.mjs";
import { governorateLocations, governorateLocationId } from "../../utils/homeThemeRules.mjs";
import { jordanInstant, tripDateInput } from "../../utils/tripRules.mjs";
import { formatFils,priceInFils } from "../../utils/experienceDetailsRules.mjs";
import { readGuideData,writeGuideData } from "../../services/localGuideService";
import { TripBadge, TripDate } from "../../components/public/trips/TripUI";
import "../../styles/public/pages/participation-requests.css";
import ReportButton from "../../components/public/reports/ReportButton";
import landscape from "../../assets/go-with-me-hero.webp";
import "../../styles/public/pages/group-outings.css";
import "../../styles/public/pages/go-with-me.css";
import "../../styles/public/pages/local-guides.css";

const name=(item,ar)=>ar?item?.name_ar||item?.name_en:item?.name_en||item?.name_ar;
const money=(value,ar)=>formatFils(priceInFils(value),ar?"ar":"en");
const prefix="customer/local-guides/";
const translate=ar=>(en,a)=>ar?a:en;

function useGuideData(path,params={}) {
    const key=JSON.stringify(params);
    const [state,setState]=useState({key:"",status:"loading",data:null});
    const [version,setVersion]=useState(0);
    useEffect(()=>{
        if(!path)return;
        const controller=new AbortController();
        readGuideData(path,JSON.parse(key),controller.signal)
            .then(data=>{if(!controller.signal.aborted)setState({key,status:"ready",data});})
            .catch(()=>{if(!controller.signal.aborted)setState({key,status:"error",data:null});});
        return ()=>controller.abort();
    },[path,key,version]);
    return {...(state.key===key?state:{status:"loading",data:null}),refresh:()=>{setState({key,status:"loading",data:null});setVersion(v=>v+1);}};
}
function Loading({state,ar}) {
    const t=translate(ar);
    return <div className="yt-trip-empty" role="status">{state.status==="error"?<>{t("Unable to load data.","تعذر تحميل البيانات.")} <button className="yt-trip-button outline" onClick={state.refresh}>{t("Retry","حاول مجدداً")}</button></>:t("Loading…","جاري التحميل…")}</div>;
}
function GuideHero({ar}) {
    const t=translate(ar);
    return <section className="yt-group-hero lg-hero">
        <img className="yt-group-hero-photo" src={landscape} alt="" fetchPriority="high"/>
        <div className="yt-group-hero-content"><div className="yt-group-hero-copy">
            <h1>{ar?<>يلا <span>معي.</span></>:<>Go <span>With Me.</span></>}</h1>
            <p>{t("See Jordan through the eyes of someone who calls it home. Meet a local guide, discover their favourite places and experience the stories behind them.","اكتشف الأردن بعين أهل البلد. قابل مرشداً محلياً، واكتشف الأماكن والقصص من شخص يعرفها.")}</p>
            <div className="yt-trip-actions"><Link className="yt-trip-button gold" to="/go-with-me#guides">{t("Find a local guide","لاقي مرشد محلي")}<ArrowRight size={17}/></Link><Link className="yt-trip-button light" to="/go-with-me?view=profile">{t("Become a guide","كن مرشداً محلياً")}</Link></div>
        </div></div>
    </section>;
}
function RequestForm({guide,ar,onClose}) {
    const t=translate(ar),[form,setForm]=useState({starts_at:"",people:"1",message:""}),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false),[done,setDone]=useState(false);
    const lock=useRef(false);
    const update=key=>({value:form[key],onChange:e=>setForm(v=>({...v,[key]:e.target.value}))});
    async function submit(e) {
        e.preventDefault();if(lock.current||done)return;
        const start=jordanInstant(form.starts_at);
        if(!start||start<=new Date()){setNotice(t("Choose a future date and time.","اختر تاريخاً ووقتاً في المستقبل."));return;}
        lock.current=true;setBusy(true);setNotice("");
        try { await writeGuideData(prefix+guide.id+"/requests","post",{starts_at:start.toISOString(),people:Number(form.people),message:form.message.trim()});setDone(true); }
        catch(error){setNotice(error.response?.status===409?t("This time is unavailable or you already requested it.","هذا الموعد غير متاح أو لديك طلب سابق."):t("Could not confirm the request. Check My requests before retrying.","تعذر تأكيد الطلب. تحقق من طلباتي قبل المحاولة."));}
        finally{lock.current=false;setBusy(false);}
    }
    return <div className="lg-request-form">{done?<div role="status"><h3>{t("Request sent","تم إرسال الطلب")}</h3><p>{t("Your guide must accept before the visit is confirmed.","لا تتأكد الزيارة حتى يوافق المرشد.")}</p><Link className="yt-trip-button" to="/go-with-me?view=requests&direction=outgoing">{t("Track my request","تابع طلبي")}</Link></div>:<form onSubmit={submit}>
        <h3>{t("Request a private experience","اطلب تجربة خاصة")}</h3>
        <label>{t("Date and time · Jordan time","التاريخ والوقت · توقيت الأردن")}<input type="datetime-local" min={tripDateInput(new Date())} required {...update("starts_at")}/></label>
        <label>{t("People","عدد الأشخاص")}<input type="number" min="1" max={guide.max_people} required {...update("people")}/></label>
        <label>{t("Message to guide (optional)","رسالة للمرشد (اختياري)")}<textarea maxLength={1000} rows={2} {...update("message")}/></label>
        <p>{t("No payment is collected. The guide confirms availability.","لا يتم تحصيل أي دفعة. المرشد يؤكد التوفر.")}</p>
        {notice&&<p role="alert" className="yt-trip-notice error">{notice}</p>}
        <div className="yt-trip-actions"><button disabled={busy} className="yt-trip-button">{busy?t("Sending…","جاري الإرسال…"):t("Send request","إرسال الطلب")}</button><button className="yt-trip-button outline" type="button" disabled={busy} onClick={onClose}>{t("Cancel","إلغاء")}</button></div>
    </form>}</div>;
}
function GuideCard({guide,ar,user}) {
    const t=translate(ar),[open,setOpen]=useState(false);
    const own=Number(user?.id)===Number(guide.user_id), customer=canAccessPortal(user,"customer");
    return <article className="lg-card">
        <div className="lg-card-head"><div className="gwm-avatar">{guide.first_name?.slice(0,1)||<Compass size={22}/>}</div><div><h3>{guide.first_name}</h3><span className="gwm-provider"><BadgeCheck size={16}/>{t("Profile approved","ملف معتمد")}</span></div></div>
        <h2>{guide.title}</h2><p className="lg-bio">{guide.bio}</p>
        <div className="yt-trip-meta"><span><MapPin size={16}/>{name(guide.location,ar)}</span><span><Languages size={16}/>{guide.languages}</span><span><Clock size={16}/>{guide.duration_minutes} {t("min","دقيقة")}</span><span><Users size={16}/>{t("Up to","حتى")} {guide.max_people} {t("people","أشخاص")}</span></div>
        <div className="yt-trip-foot"><div className="yt-trip-price"><strong>{money(guide.price_per_person,ar)}</strong><small>{t("per person","للشخص")}</small></div>
            {own?<Link className="yt-trip-button outline" to="/go-with-me?view=profile">{t("My profile","ملفي")}</Link>:customer?<button type="button" className="yt-trip-button" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{t("Request a tour","اطلب جولة")}<ArrowRight size={16}/></button>:!user?<Link className="yt-trip-button" to={customerAuthPath("login","/go-with-me")}>{t("Sign in to request","سجل الدخول للطلب")}</Link>:null}</div>
        {!own&&<ReportButton ar={ar} type="user" id={guide.user_id} name={guide.first_name} label={t("Report guide","الإبلاغ عن المرشد")}/>}
        {open&&<RequestForm guide={guide} ar={ar} onClose={()=>setOpen(false)}/>}
    </article>;
}
function Directory({ar,user,locations,allLocations}) {
    const t=translate(ar),[params,setParams]=useSearchParams(),[draft,setDraft]=useState(()=>({q:params.get("q")||"",location_id:params.get("location_id")||"",budget:params.get("budget")||""}));
    const filters=Object.fromEntries(["q","location_id","budget","page"].flatMap(k=>params.get(k)?[[k,params.get(k)]]:[]));
    if(allLocations.length&&filters.location_id){const id=governorateLocationId(allLocations,filters.location_id);if(id)filters.location_id=id;else delete filters.location_id;}
    const state=useGuideData("discovery/local-guides",filters);
    const selectedGovernorate=governorateLocationId(allLocations,draft.location_id);
    const field=key=>({value:draft[key],onChange:e=>setDraft(v=>({...v,[key]:e.target.value}))});
    function submit(e){e.preventDefault();setParams(Object.fromEntries(Object.entries({...draft,location_id:selectedGovernorate}).filter(([,v])=>v!=="")));}
    function page(n){setParams({...filters,page:String(n)});}
    return <><div className="lg-trust"><span><ShieldCheck size={19}/>{t("Profiles reviewed by the platform","ملفات يراجعها الموقع")}</span><span><CalendarDays size={19}/>{t("Request a visit, then await confirmation","اطلب الزيارة ثم انتظر التأكيد")}</span><span><MapPin size={19}/>{t("Public meeting points","نقاط لقاء عامة")}</span></div>
        <section id="guides" className="gwm-layout"><aside><form className="gwm-filters" onSubmit={submit}><h2>{t("Find your guide","لاقي مرشدك")}</h2>
            <label>{t("Experience or language","التجربة أو اللغة")}<input type="search" maxLength={100} {...field("q")}/></label>
            <label>{t("Governorate","المحافظة")}<select {...field("location_id")} value={selectedGovernorate}><option value="">{t("All of Jordan","كل الأردن")}</option>{locations.map(x=><option key={x.id} value={x.id}>{name(x,ar)}</option>)}</select></label>
            <label>{t("Max price per person (JOD)","أعلى سعر للشخص (د.أ)")}<input type="number" min="0" max="9999999" step=".001" {...field("budget")}/></label><button className="yt-trip-button">{t("Apply filters","طبق الفلاتر")}</button>
            <button type="button" className="yt-trip-button outline" onClick={()=>{setDraft({q:"",location_id:"",budget:""});setParams({});}}>{t("Clear filters","إزالة الفلاتر")}</button></form></aside>
            <div><div className="gwm-results-head"><div><h2>{t("Meet your local guides","تعرف على مرشدين محليين")}</h2>{state.data&&<p role="status">{state.data.total} {t("guides","مرشد")}</p>}</div></div>
            {state.status!=="ready"?<Loading state={state} ar={ar}/>:state.data.data.length?<div className="gwm-grid">{state.data.data.map(g=><GuideCard key={g.id} guide={g} ar={ar} user={user}/>)}</div>:<div className="yt-trip-empty"><Compass size={34}/><h3>{t("No guides match yet","لا يوجد مرشدون مطابقون حالياً")}</h3><p>{t("Try another region or apply to share your own local experience.","جرب محافظة أخرى أو قدم طلباً لمشاركة خبرتك المحلية.")}</p></div>}
            {state.data?.last_page>1&&<div className="yt-trip-pagination"><button className="yt-trip-button outline" disabled={state.data.current_page<=1} onClick={()=>page(state.data.current_page-1)}>{t("Previous","السابق")}</button><span>{state.data.current_page} / {state.data.last_page}</span><button className="yt-trip-button outline" disabled={state.data.current_page>=state.data.last_page} onClick={()=>page(state.data.current_page+1)}>{t("Next","التالي")}</button></div>}</div>
        </section></>;
}
function ProfileForm({profile,ar,locations,refresh}) {
    const t=translate(ar),[form,setForm]=useState(()=>({title:profile?.title||"",bio:profile?.bio||"",languages:profile?.languages||"",location_id:String(profile?.location_id||""),meeting_point:profile?.meeting_point||"",duration_minutes:String(profile?.duration_minutes||90),max_people:String(profile?.max_people||4),price_per_person:String(profile?.price_per_person??"")}));
    const [busy,setBusy]=useState(false),[error,setError]=useState("");const lock=useRef(false);
    const field=key=>({value:form[key],onChange:e=>setForm(v=>({...v,[key]:e.target.value}))});
    async function save(e){e.preventDefault();if(lock.current)return;lock.current=true;setBusy(true);setError("");try{await writeGuideData(prefix+"profile","put",form);refresh();}catch(err){setError(err.response?.status===409?t("Resolve future requests before editing.","عالج الطلبات القادمة قبل التعديل."):t("Could not save. Check the required fields.","تعذر الحفظ. تحقق من الحقول."));}finally{lock.current=false;setBusy(false);}}
    return <form className="yt-trip-panel lg-profile" onSubmit={save}>
        <h2>{t("Share your local knowledge","شارك خبرتك المحلية")}</h2><p>{t("Start with one signature experience. Your profile must be reviewed before it appears publicly. Approval does not certify a tourism licence.","ابدأ بتجربة واحدة مميزة. يراجع الموقع ملفك قبل نشره، والموافقة ليست ترخيصاً سياحياً.")}</p>
        {profile&&<p role="status" className="yt-trip-notice">{t("Profile status","حالة الملف")}: {({pending:t("Pending review","قيد المراجعة"),approved:t("Approved","معتمد"),rejected:t("Rejected","مرفوض")})[profile.status]} {profile.review_note}</p>}
        <div className="yt-trip-form-grid">
            <label className="wide">{t("Experience title","عنوان التجربة")}<input required maxLength={160} {...field("title")}/></label>
            <label>{t("Your governorate","محافظتك")}<select required {...field("location_id")}><option value="">{t("Select governorate","اختر المحافظة")}</option>{locations.map(x=><option key={x.id} value={x.id}>{name(x,ar)}</option>)}</select></label>
            <label>{t("Languages you speak","اللغات التي تتحدثها")}<input required maxLength={120} {...field("languages")}/></label>
            <label className="wide">{t("About you and your experience","عن خبرتك والتجربة")}<textarea required rows={5} maxLength={3000} {...field("bio")}/></label>
            <label className="wide">{t("Public meeting point","نقطة لقاء عامة")}<input required maxLength={255} {...field("meeting_point")}/></label>
            <label>{t("Duration (minutes)","المدة بالدقائق")}<input type="number" min="30" max="720" required {...field("duration_minutes")}/></label>
            <label>{t("Maximum group size","أقصى عدد أشخاص")}<input type="number" min="1" max="30" required {...field("max_people")}/></label>
            <label>{t("Price per person (JOD)","السعر للشخص (د.أ)")}<input type="number" min="0" max="9999999" step=".001" required {...field("price_per_person")}/></label>
        </div>{error&&<p role="alert" className="yt-trip-notice error">{error}</p>}<button className="yt-trip-button" disabled={busy}>{busy?t("Saving…","جاري الحفظ…"):t("Submit for review","إرسال للمراجعة")}</button>
    </form>;
}
function Profile({ar,locations}) {
    const state=useGuideData(prefix+"profile");
    return state.status!=="ready"?<Loading state={state} ar={ar}/>:<ProfileForm key={JSON.stringify(state.data)} profile={state.data} ar={ar} locations={locations} refresh={state.refresh}/>;
}
function RequestList({ar}) {
    const t = translate(ar);
    const [params, setParams] = useSearchParams();
    const direction = params.get("direction") === "incoming" ? "incoming" : "outgoing";
    const options = ["pending", "accepted", "rejected", "withdrawn"];
    const status = options.includes(params.get("status")) ? params.get("status") : "";
    const rawPage = Number(params.get("page"));
    const page = Number.isInteger(rawPage) && rawPage > 0 && rawPage <= 10000 ? rawPage : 1;
    const state = useGuideData(prefix + "requests", {direction, ...(status ? {status} : {}), page});
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState(null);
    const lock = useRef(false);
    function navigate(nextDirection, nextStatus = "", nextPage = 1) {
        setNotice(null);
        setParams({view:"requests", direction:nextDirection, ...(nextStatus ? {status:nextStatus} : {}), ...(nextPage > 1 ? {page:String(nextPage)} : {})});
    }
    async function decide(id, decision) {
        if (lock.current) return;
        lock.current = true; setBusy(true); setNotice(null);
        try {
            await writeGuideData(prefix + "requests/" + id, "patch", {status:decision});
            setNotice({error:false, text:decision === "accepted" ? t("Request accepted. The visit is confirmed.","تم قبول الطلب وتأكيد الزيارة.") : decision === "rejected" ? t("Request declined.","تم رفض الطلب.") : t("Request withdrawn.","تم سحب الطلب.")});
        } catch {
            setNotice({error:true,text:t("Unable to change this request. It may have changed or the time may no longer be available.","تعذر تعديل الطلب. قد يكون تغير أو أصبح الموعد غير متاح.")});
        } finally {
            lock.current = false; setBusy(false); state.refresh();
        }
    }
    const rows = state.data?.data || [];
    return <section className="yt-trip-panel lg-requests-panel">
        <div className="yr-head"><div><h2>{t("Guide requests","طلبات المرشدين")}</h2><p>{t("Track your sent requests or respond to people who want to explore with you.","تابع طلباتك المرسلة أو رد على الأشخاص الراغبين بالاستكشاف معك.")}</p></div>
            <button className="yt-trip-button outline compact" type="button" disabled={busy} onClick={state.refresh}>{t("Refresh","تحديث")}</button></div>
        <nav className="yr-tabs" aria-label={t("Request direction","نوع الطلب")}>
            {["outgoing","incoming"].map(value=><button key={value} type="button" aria-pressed={direction===value} disabled={busy} onClick={()=>navigate(value)}>{value==="incoming"?t("Received requests","الطلبات الواردة"):t("Sent requests","الطلبات المرسلة")}</button>)}
        </nav>
        <div className="yr-filter"><label>{t("Status","الحالة")} <select value={status} disabled={busy} onChange={e=>navigate(direction,e.target.value)}>
            <option value="">{t("All statuses","كل الحالات")}</option><option value="pending">{t("Awaiting approval","بانتظار الموافقة")}</option><option value="accepted">{t("Accepted","مقبول")}</option><option value="rejected">{t("Declined","مرفوض")}</option><option value="withdrawn">{t("Withdrawn","مسحوب")}</option>
        </select></label>{state.data&&<span>{state.data.total} {t("requests","طلبات")}</span>}</div>
        {notice&&<p role={notice.error?"alert":"status"} className={"yt-trip-notice"+(notice.error?" error":"")}>{notice.text}</p>}
        {state.status!=="ready"?<Loading state={state} ar={ar}/>:rows.length?<div className="yr-list">{rows.map(r=>{
            const upcoming = new Date(r.starts_at)>new Date();
            return <article key={r.id} className="yr-card">
                <div className="yr-details"><div className="yr-card-top"><h3>{r.title}</h3><TripBadge status={r.status} ar={ar}/></div>
                    <p className="yr-person">{r.incoming?t("From","من")+": "+(r.requester||"—"):t("Guide","المرشد")+": "+(r.guide_name||"—")}</p>
                    <div className="yt-trip-meta"><span><CalendarDays size={16}/><TripDate value={r.starts_at} ar={ar}/></span><span><Users size={16}/>{r.people} {t("people","أشخاص")}</span><span>{money(r.price_per_person,ar)} {t("per person","للشخص")}</span></div>
                    {r.message&&<p className="yr-message">{r.message}</p>}
                    {r.meeting_point&&<p className="yr-meeting"><MapPin size={16}/>{r.meeting_point}</p>}
                    {r.status==="pending"&&<p className="yr-hint">{!upcoming?t("This request has passed its start time.","انتهى وقت هذا الطلب."):r.incoming?t("Accept to confirm the visit, or decline if unavailable.","اقبل لتأكيد الزيارة أو ارفض إذا لم يتوفر الموعد."):t("Waiting for the guide to respond. Your visit is not confirmed yet.","بانتظار رد المرشد. زيارتك غير مؤكدة بعد.")}</p>}
                </div>
                {upcoming&&<div className="yt-trip-actions yr-actions">{r.incoming&&r.status==="pending"?<>
                    <button className="yt-trip-button" disabled={busy} onClick={()=>decide(r.id,"accepted")}>{t("Accept request","قبول الطلب")}</button>
                    <button className="yt-trip-button outline yr-decline" disabled={busy} onClick={()=>decide(r.id,"rejected")}>{t("Decline request","رفض الطلب")}</button>
                </>:!r.incoming&&["pending","accepted"].includes(r.status)?<button className="yt-trip-button outline" disabled={busy} onClick={()=>decide(r.id,"withdrawn")}>{t("Withdraw","سحب الطلب")}</button>:null}</div>}
            </article>;
        })}</div>:<div className="yt-trip-empty"><h3>{direction==="incoming"?t("No received requests","لا توجد طلبات واردة"):t("No sent requests","لا توجد طلبات مرسلة")}</h3><p>{t("Requests matching this filter will appear here.","ستظهر الطلبات المطابقة هنا.")}</p>{direction==="outgoing"&&!status&&<Link className="yt-trip-button" to="/go-with-me">{t("Find a guide","لاقي مرشد")}</Link>}</div>}
        {state.data&&(state.data.last_page>1||page>1)&&<div className="yt-trip-pagination"><button className="yt-trip-button outline" disabled={busy||page<=1} onClick={()=>navigate(direction,status,page-1)}>{t("Previous","السابق")}</button><span>{page} / {state.data.last_page}</span><button className="yt-trip-button outline" disabled={busy||page>=state.data.last_page} onClick={()=>navigate(direction,status,page+1)}>{t("Next","التالي")}</button></div>}
    </section>;
}

export default function GoWithMePage() {
    const {language}=useOutletContext(),ar=language==="ar",t=translate(ar),{user,loading}=useAuth(),[params]=useSearchParams();
    const view=params.get("view"),options=useTripData("options"),locations=governorateLocations(options.data?.locations||[]);
    const protectedView=["profile","requests"].includes(view);
    return <><GuideHero ar={ar}/><div className="yt-trip-wrap yt-group-results gwm-workspace lg-workspace">
        <nav className="lg-nav" aria-label={t("Guide navigation","قائمة المرشدين")}><Link className={!protectedView?"active":""} to="/go-with-me">{t("Find a guide","المرشدون")}</Link><Link className={view==="profile"?"active":""} to="/go-with-me?view=profile">{t("My guide profile","ملفي كمرشد")}</Link><Link className={view==="requests"?"active":""} to="/go-with-me?view=requests">{t("My requests","طلباتي")}</Link></nav>
        {protectedView?loading?<Loading state={{status:"loading"}} ar={ar}/>:!canAccessPortal(user,"customer")?<div className="yt-trip-empty"><p>{t("A customer account is required.","يلزم حساب عميل.")}</p>{!user&&<Link className="yt-trip-button" to={customerAuthPath("login","/go-with-me?view="+view)}>{t("Sign in","تسجيل الدخول")}</Link>}</div>:view==="profile"?<Profile ar={ar} locations={locations}/>:<RequestList ar={ar}/>:<Directory ar={ar} user={user} locations={locations} allLocations={options.data?.locations||[]}/>}
    </div></>;
}
