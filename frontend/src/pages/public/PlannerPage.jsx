import {useEffect,useRef,useState} from "react";
import {Link,Navigate,useLocation,useOutletContext,useSearchParams} from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import useTripData from "../../hooks/useTripData";
import {canAccessPortal} from "../../utils/authRules";
import {customerAuthPath} from "../../utils/customerAuthRules.mjs";
import {homeLocationLabels} from "../../utils/homeThemeRules.mjs";
import {makePlan,plannerDate,remaining} from "../../utils/plannerRules.mjs";
import {plannerProblem} from "../../utils/plannerProblem.mjs";
import {planner} from "../../services/plannerService";
import "../../styles/public/pages/planner.css";

export default function PlannerPage(){
    const {language}=useOutletContext(),{user,loading}=useAuth(),loc=useLocation();
    if(loading)return <p role="status">{language==="ar"?"جارٍ التحميل…":"Loading…"}</p>;
    if(!user)return <Navigate replace to={customerAuthPath("login",loc.pathname+loc.search+loc.hash)}/>;
    if(!canAccessPortal(user,"customer"))return <p>{language==="ar"?"المخطط لحسابات العملاء فقط":"Customer account required"}</p>;
    return <Builder key={user.id} language={language}/>;
}

function Builder({language}){
    const ar=language==="ar",t=(en,arabic)=>ar?arabic:en;
    const [params,setParams]=useSearchParams(),challenge=params.get("mode")==="budget";
    const {hash}=useLocation(),options=useTripData("options");
    const [now]=useState(()=>Date.now());
    const [plan,setPlan]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
    const [page,setPage]=useState(1),[version,reload]=useState(0),[history,setHistory]=useState(null);
    const [issue,setIssue]=useState(null),dayField=useRef(null);
    const result=useRef(null),list=useRef(null),lock=useRef(false);
    const labels=homeLocationLabels(options.data?.locations||[],language);
    const money=n=>new Intl.NumberFormat(ar?"ar-JO":"en-JO",{maximumFractionDigits:3}).format(n)+t(" JOD"," د.أ");
    const date=(value,time=false)=>new Date(value).toLocaleString(ar?"ar-JO":"en-GB",{timeZone:"Asia/Amman",...(time?{timeStyle:"short"}:{dateStyle:"medium"})});
    useEffect(()=>{
        const c=new AbortController();
        planner("list",{page,signal:c.signal}).then(data=>{
            if(c.signal.aborted)return;
            if(page>1&&!data.data.length){setPage(page-1);return;}
            setHistory(data);
            if(hash==="#plans"&&version===0)requestAnimationFrame(()=>list.current?.scrollIntoView());
        }).catch(()=>{if(!c.signal.aborted)setHistory(false);});
        return ()=>c.abort();
    },[page,version,hash]);
    function refresh(next){
        setHistory(null);setPage(next);reload(x=>x+1);
    }
    async function run(action,id,payload){
        if(lock.current)return;
        lock.current=true;setBusy(true);setError("");setIssue(null);
        try{
            const data=await planner(action,{id,payload});
            if(action==="save")setPlan(old=>({...old,is_saved:data.is_saved}));
            else if(action==="remove")setPlan(null);
            else setPlan(data);
            if(action!=="open")refresh(action==="generate"?1:page);
        }catch(e){
            const status=e.response?.status;
            if(status===422&&action==="generate"){
                setIssue(e.response.data||{});
                return;
            }
            setError(status===429?t("Plan limit reached. Try later.","وصلت لحد الخطط، جرب لاحقاً."):
                status===422?t("Check the times and preferences. Try another day or a wider budget.","تأكد من الوقت والتفضيلات. جرب يوم ثاني أو ميزانية أكبر."):
                status===401?t("Sign in again.","سجّل دخولك مرة ثانية."):t("Could not complete this action. Check your plans before retrying.","تعذرت العملية. راجع خططك قبل المحاولة من جديد."));
        }finally{
            lock.current=false;setBusy(false);requestAnimationFrame(()=>result.current?.focus());
        }
    }
    function applySuggestion(){
        dayField.current.value=issue.suggested_date;
        dayField.current.focus();
        setIssue(null);
    }
    function submit(e){
        e.preventDefault();
        const body=makePlan(Object.fromEntries(new FormData(e.currentTarget)),challenge,language,Date.now());
        setPlan(null);
        if(!body){setError(t("Check your dates, group size, budget and preferences. End after the start, within the same day.","راجع التاريخ والعدد والميزانية والتفضيلات. النهاية بعد البداية بنفس اليوم."));result.current?.focus();return;}
        run("generate",null,body);
    }
    return <div className="yt-planner">
        <header><div><Link to="/">{t("Home","الرئيسية")}</Link> / <a href="#plans">{t("My plans","خططي")}</a>
        <h1>{t("Plan your outing","خطط لطشتك")}</h1><p>{t("Pick a day and a group budget. We’ll find activities that fit.","اختار يوم وميزانية للمجموعة، ومنرتّبلك أنشطة بتناسبكم.")}</p></div>
        <img src="/images/home/theme/planner.jpg" alt=""/></header>
        <div className="yp-grid"><section>
        <div className="yp-row">{[false,true].map(flag=><button type="button" key={String(flag)} disabled={busy} aria-pressed={challenge===flag} onClick={()=>{setParams(flag?{mode:"budget"}:{});setError("");setIssue(null);setPlan(null);}}>{flag?t("Budget challenge","تحدي الميزانية"):t("Day planner","مخطط اليوم")}</button>)}</div>
        {options.data?<form onSubmit={submit} onChange={()=>{setIssue(null);setError("");}}><fieldset disabled={busy}>
        <label className="wide">{t("Where?","وين؟")}<select name="location" required><option value="">{t("Choose location","اختر المنطقة")}</option>{options.data.locations.map(x=><option key={x.id} value={x.id}>{labels.get(String(x.id))||x.name_en}</option>)}</select></label>
        <label>{t("Date","التاريخ")}<input ref={dayField} type="date" name="day" required min={plannerDate(0,now)} max={plannerDate(90,now)} defaultValue={plannerDate(2,now)}/></label>
        <label>{t("People","عدد الأشخاص")}<input name="people" type="number" min="1" max="50" defaultValue="2" required/></label>
        <label>{t("From (Jordan)","من بتوقيت الأردن")}<input name="start" type="time" defaultValue="10:00" required/></label>
        <label>{t("Until","إلى")}<input name="end" type="time" defaultValue="18:00" required/></label>
        <label>{t("Group budget (JOD)","ميزانية المجموعة (د.أ)")}<input type="number" min="0" max="999999999.999" step="0.001" name="budget" placeholder={challenge?"30":t("Optional","اختياري")} required={challenge}/></label>
        <label>{t("Activity","نوع النشاط")}<select name="category"><option value="">{t("Any activity","كل الأنشطة")}</option>{options.data.categories.map(x=><option key={x.id} value={x.id}>{ar?x.name_ar||x.name_en:x.name_en}</option>)}</select></label>
        <label className="wide">{t("Getting around","التنقل")}<select name="transport">{[["","No preference","بدون تفضيل"],["walking","Walking","مشي"],["private_car","Car","سيارة"],["taxi","Taxi","تاكسي"],["public_transport","Public transport","مواصلات عامة"],["mixed","Mixed","متنوع"]].map(([v,en,a])=><option key={v} value={v}>{t(en,a)}</option>)}</select></label>
        <label className="wide">{t("What do you feel like doing?","شو حابين تعملوا؟")}<textarea name="prompt" required maxLength={2000} placeholder={t("A quiet café and a pottery workshop","قعدة هادية بمقهى وورشة فخار")}/></label>
        <small className="wide">{t("Plans appear in your history. Up to 10 a day. Avoid personal details. AI may assist with suggestions.","الخطط بتظهر بالسجل، حتى ١٠ باليوم. تجنب البيانات الشخصية. قد نستخدم الذكاء الاصطناعي للاقتراحات.")}</small>
        <button className="wide solid">{busy?t("Working…","لحظة…"):t("Build my plan","رتّب طشتي")}</button>
        </fieldset></form>:options.status==="loading"?<p>…</p>:<button onClick={options.refresh}>{t("Retry loading locations","إعادة تحميل المناطق")}</button>}
        </section>
        <section ref={result} tabIndex={-1} aria-live="polite"><h2>{t("Your itinerary","برنامج الطشة")}</h2>
        {error&&<p role="alert">{error}</p>}
        {issue&&<div><p role="alert">{plannerProblem(issue,ar)}</p>
        {issue.reason==="budget"&&Number.isSafeInteger(issue.minimum_group_fils)&&<p>{t("Lowest group price found","أقل سعر وجدناه للمجموعة")} · {money(issue.minimum_group_fils/1000)}</p>}
        {issue.suggested_date&&<><p>{t("A matching activity was found at the same hours. Availability is checked again when you build the plan.","لقينا نشاط مناسب بنفس الفترة. بنتأكد من التوفر مرة ثانية لما تطلب الخطة.")}</p>
        <button type="button" onClick={applySuggestion}>{t("Use date","استخدم تاريخ")} {date(issue.suggested_date+"T12:00:00+03:00")}</button></>}
        <p><Link to="/explore">{t("Explore experiences","استكشف التجارب")}</Link></p></div>}
        {plan?<><p>{labels.get(String(plan.location_id))} · {date(plan.starts_at)} · {plan.participants_count} {t("people","أشخاص")}</p>
        {(plan.primary_items||[]).map(x=><div className="yp-stop" key={x.id}><small>{date(x.starts_at,true)} – {date(x.ends_at,true)}</small>
        <div className="yp-row">{x.service_id?<Link to={"/experiences/"+x.service_id}>{x.title}</Link>:x.title}<strong>{money(x.estimated_cost)}</strong></div></div>)}
        <div className="yp-bill"><strong>{t("Group total","مجموع المجموعة")} · {money(plan.estimated_total)}</strong>
        {remaining(plan)!=null&&<div>{t("Remaining","المتبقي")} · {money(remaining(plan))}</div>}</div>
        <p>{t("Estimate only. Travel costs excluded. Check current availability before booking.","تكلفة تقديرية بدون المواصلات. الخطة ما بتحجز مقاعد، تأكد من التوفر قبل الحجز.")}</p>
        <div className="yp-row">{plan.status==="generated"&&<button disabled={busy} className="solid" onClick={()=>run("save",plan.id,{is_saved:!plan.is_saved})}>{plan.is_saved?t("Unsave","إلغاء الحفظ"):t("Save plan","احفظ الخطة")}</button>}
        <button disabled={busy} onClick={()=>{if(window.confirm(t("Delete this plan from history?","حذف الخطة من السجل؟")))run("remove",plan.id);}}>{t("Delete","حذف")}</button></div></>:!issue&&!error&&<p>{busy?t("Loading…","جارٍ التحميل…"):t("Choose your preferences to see available stops and group costs here.","حدد تفضيلاتك عشان تشوف الأنشطة المتاحة وتكلفتها للمجموعة هون.")}</p>}
        </section></div>
        <section id="plans" ref={list}><h2>{t("My plans","خططي")}</h2>
        {history===false?<button onClick={()=>refresh(page)}>{t("Retry","حاول مرة ثانية")}</button>:!history?<p>…</p>:<>
        {!history.data.length&&<p>{t("No plans yet.","لسا ما عندك خطط.")}</p>}
        {history.data.map(x=><div key={x.id} className="yp-row yp-entry"><span>{x.is_saved?"★ ":""}{labels.get(String(x.location_id))||x.title} · {date(x.starts_at)} · {money(x.estimated_total)}</span><button disabled={busy} onClick={()=>run("open",x.id)}>{t("Open","افتح")} #{x.id}</button></div>)}
        {history.last_page>1&&<div className="yp-row"><button disabled={busy||page===1} onClick={()=>refresh(page-1)}>{t("Back","السابق")}</button>{page} / {history.last_page}<button disabled={busy||page>=history.last_page} onClick={()=>refresh(page+1)}>{t("Next","التالي")}</button></div>}</>}
        </section></div>;
}
