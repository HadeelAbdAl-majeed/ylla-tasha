// YLLA_GOVERNORATES_ONLY_V1
import {useEffect,useRef,useState} from "react";
import {ArrowRight,Bookmark,CalendarDays,CheckCircle2,Clock3,Coffee,LoaderCircle,Map,MapPin,Mountain,Palette,Pencil,Route,Sparkles,Trash2,Users,Wallet} from "lucide-react";
import {Link,Navigate,useLocation,useOutletContext,useSearchParams} from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import useTripData from "../../hooks/useTripData";
import {canAccessPortal} from "../../utils/authRules";
import {customerAuthPath} from "../../utils/customerAuthRules.mjs";
import {homeLocationLabels,governorateLocations,governorateLocationId} from "../../utils/homeThemeRules.mjs";
import {budgetPreview,makePlan,plannerDate,planBreakdown} from "../../utils/plannerRules.mjs";
import {plannerProblem} from "../../utils/plannerProblem.mjs";
import {planner} from "../../services/plannerService";
import plannerHeroPhoto from "../../assets/planner-lifestyle-hero.webp";
import "../../styles/public/pages/group-outings.css";
import {WeatherPreview,WeatherPlanSummary} from "../../components/public/planner/WeatherPlanner";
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
    const [draft,setDraft]=useState(()=>({prompt:"",budget:"",people:"2",travel:"",location:"",day:plannerDate(2,Date.now()),start:"10:00",end:"18:00",category:"",transport:""}));
    const formRef=useRef(null);
    const preview=budgetPreview(draft.budget,draft.people,draft.travel);
    const change=name=>event=>setDraft(old=>({...old,[name]:event.target.value}));
    function updatePrompt(value){setDraft(old=>({...old,prompt:old.prompt.trim()?old.prompt.trim()+", "+value:value}));setIssue(null);setError("");}
    const [plan,setPlan]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
    const [page,setPage]=useState(1),[version,reload]=useState(0),[history,setHistory]=useState(null);
    const [issue,setIssue]=useState(null),dayField=useRef(null);
    const result=useRef(null),list=useRef(null),lock=useRef(false);
    const locations=options.data?.locations||[];
    const governorates=governorateLocations(locations);
    const labels=homeLocationLabels(locations,language);
    const governorateLabels=homeLocationLabels(governorates,language);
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
        setDraft(old=>({...old,day:issue.suggested_date}));
        dayField.current.focus();
        setIssue(null);
    }
    function submit(e){
        e.preventDefault();
        const body=makePlan(draft,challenge,language,performance.timeOrigin + e.timeStamp);
        setPlan(null);
        if(!body){setError(t("Check your dates, group size, budget and preferences. End after the start, within the same day.","راجع التاريخ والعدد والميزانية والتفضيلات. النهاية بعد البداية بنفس اليوم."));result.current?.focus();return;}
        run("generate",null,body);
    }
    function refine(){
        const localDateTime=value=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Amman",dateStyle:"short",timeStyle:"short"}).format(new Date(value)).split(" ");
        const [day,start]=localDateTime(plan.starts_at);
        const [,end]=localDateTime(plan.ends_at);
        setParams(plan.plan_type==="budget_challenge"?{mode:"budget"}:{});
        setDraft({...draft,prompt:plan.prompt||draft.prompt,location:governorateLocationId(locations,plan.location_id||""),day,start,end,
            people:String(plan.participants_count),budget:plan.budget==null?"":String(plan.budget),category:String(plan.preferences_snapshot?.category_id||""),
            transport:plan.transportation||"",travel:planBreakdown(plan).travel===null?"":String(planBreakdown(plan).travel)});
        formRef.current?.querySelector("textarea")?.focus();
        formRef.current?.scrollIntoView({block:"start"});
    }
    return <>
        <header className="yt-group-hero yp-shared-hero">
            <img className="yt-group-hero-photo" src={plannerHeroPhoto} alt="" fetchPriority="high"/>
            <div className="yt-group-hero-content"><div className="yt-group-hero-copy">
                <h1>{challenge?<>{t("AI Budget","طشتك على")} <span>{t("Challenge.","قد ميزانيتك.")}</span></>:<>{t("Plan with","خطط حسب")} <span>{t("the weather.","الطقس.")}</span></>}</h1>
                <p>{challenge?t("Tell us what you love, who’s coming and how much you want to spend. We’ll build an outing around available experiences in Jordan.","احكيلنا شو بتحبوا، كم شخص معك وقديش ميزانيتكم. بنرتبلكم طشة من التجارب المتاحة بالأردن."):t("Tell us when and where. AI builds your outing around real hourly forecasts, with indoor alternatives when conditions change.","حدد وين ومتى. الذكاء الاصطناعي برتب طشتك حسب توقعات الطقس بالساعة، مع بدائل داخلية عند تغير الجو.")}</p>
                <div className="yt-trip-actions">
                    <a className="yt-trip-button gold" href="#planner-form">{t("Start planning","ابدأ التخطيط")}<ArrowRight size={17}/></a>
                    <a className="yt-trip-button light" href="#plans">{t("My plans","خططي")}</a>
                </div>
            </div></div>
        </header>
        <div className="yt-planner">
        <nav className="yp-mode" aria-label={t("Planning mode","نوع التخطيط")}>
            {[false,true].map(flag=><button type="button" key={String(flag)} disabled={busy} aria-pressed={challenge===flag} onClick={()=>{setParams(flag?{mode:"budget"}:{});setError("");setIssue(null);setPlan(null);}}>{flag?t("AI Budget Challenge","تحدي الميزانية"):t("Real-Time Weather-Adaptive Planning","التخطيط الذكي حسب الطقس")}</button>)}
        </nav>
        <div className="yp-grid">
            <section className="yp-input-panel" id="planner-form">
                <div className="yp-panel-heading"><div><h2>{t("Make it your tasha","خلّيها طشتك")}</h2><p>{t("Start with what you have in mind.","ابدأ باللي ببالك.")}</p></div><Sparkles size={24} aria-hidden="true"/></div>
                {options.data?<form ref={formRef} onSubmit={submit} onChange={()=>{setIssue(null);setError("");}}>
                    <fieldset disabled={busy}>
                        <label className="wide yp-prompt">{t("What do you feel like doing?","شو حابين تعملوا؟")}<textarea name="prompt" required maxLength={2000} value={draft.prompt} onChange={change("prompt")} placeholder={t("We’re two friends who love local food, walking and hidden gems…","إحنا صحاب بنحب الأكل البلدي والمشي والأماكن المميزة…")}/></label>
                        <div className="wide yp-quick-prompts" aria-label={t("Outing ideas","أفكار للطشة")}>
                            {[[Coffee,"Cafés & food","قهاوي وأكل","Local cafés and food experiences","قهاوي وتجارب أكل بلدي"],[Mountain,"Nature & walking","طبيعة ومشي","Nature walks and outdoor activities","مشي بالطبيعة وأنشطة خارجية"],[Palette,"Culture & crafts","ثقافة وحرف","Culture, heritage and crafts","ثقافة وتراث وحرف"]].map(([Icon,en,a,pEn,pAr])=><button key={en} type="button" onClick={()=>updatePrompt(t(pEn,pAr))}><Icon size={15}/>{t(en,a)}</button>)}
                        </div>
                        <div className="wide yp-budget-box">
                            <div className="yp-budget-title"><Wallet size={21}/><h3>{t("Set your group budget","حدد ميزانية المجموعة")}</h3></div>
                            <label>{challenge?t("Total budget (JOD)","الميزانية الكلية (د.أ)"):t("Total budget (optional, JOD)","الميزانية الكلية (اختياري، د.أ)")}<input type="number" name="budget" min="0" max="999999999.999" step="0.001" required={challenge} value={draft.budget} onChange={change("budget")} placeholder="50"/></label>
                            <div className="yp-budget-presets" aria-label={t("Budget suggestions","ميزانيات مقترحة")}>{[20,30,50,75,100].map(amount=><button key={amount} type="button" aria-pressed={draft.budget!==""&&Number(draft.budget)===amount} onClick={()=>setDraft(old=>({...old,budget:String(amount)}))}>{money(amount)}</button>)}</div>
                            <label>{t("People","عدد الأشخاص")}<input name="people" type="number" min="1" max="50" required value={draft.people} onChange={change("people")}/></label>
                            <label>{t("Estimated group transportation (optional)","تقدير مواصلات المجموعة (اختياري)")}<input name="travel" type="number" min="0" max={draft.budget===""?"999999999.999":draft.budget} step="0.001" value={draft.travel} onChange={change("travel")} placeholder={t("Enter your own estimate","أدخل تقديرك")}/></label>
                            <small>{!challenge&&draft.budget===""?t("Transportation is included in the estimated total. Set a total budget to limit spending.","تقدير المواصلات جزء من التكلفة الإجمالية. حدد ميزانية كلية إذا بدك تحدد سقف المصاريف."):t("Your travel allowance is included in your overall budget. Leave blank if you don’t know it yet.","تقدير المواصلات جزء من ميزانيتك الكلية. اتركه فارغ إذا لسا ما بتعرف التكلفة.")}</small>
                            {preview&&<div className="yp-budget-preview"><span>{t("For activities","للأنشطة")} <strong>{money(preview.activityFils/1000)}</strong></span>{preview.perPerson!==null&&<span>{t("Budget / person","ميزانية الشخص")} <strong>{money(preview.perPerson)}</strong></span>}</div>}
                        </div>
                        <div className="wide yp-form-divider"><MapPin size={19}/><h3>{t("Where and when?","وين ومتى؟")}</h3></div>
                        <label className="wide">{t("Location","المنطقة")}<select name="location" required value={draft.location} onChange={change("location")}><option value="">{t("Choose location","اختر المنطقة")}</option>{governorates.map(x=><option key={x.id} value={x.id}>{governorateLabels.get(String(x.id))||x.name_en}</option>)}</select></label>
                        <label>{t("Date","التاريخ")}<input ref={dayField} type="date" name="day" required min={plannerDate(0,now)} max={plannerDate(challenge?90:15,now)} value={draft.day} onChange={change("day")}/></label>
                        <label>{t("Activity","نوع النشاط")}<select name="category" value={draft.category} onChange={change("category")}><option value="">{t("Any activity","كل الأنشطة")}</option>{options.data.categories.map(x=><option key={x.id} value={x.id}>{ar?x.name_ar||x.name_en:x.name_en}</option>)}</select></label>
                        <label>{t("From (Jordan)","من بتوقيت الأردن")}<input name="start" type="time" value={draft.start} onChange={change("start")} required/></label>
                        <label>{t("Until","إلى")}<input name="end" type="time" value={draft.end} onChange={change("end")} required/></label>
                        {!challenge&&<WeatherPreview locationId={draft.location} day={draft.day} start={draft.start} end={draft.end} language={language}/>}
                        <label className="wide">{t("Getting around","التنقل")}<select name="transport" value={draft.transport} onChange={change("transport")}>{[["","No preference","بدون تفضيل"],["walking","Walking","مشي"],["private_car","Car","سيارة"],["taxi","Taxi","تاكسي"],["public_transport","Public transport","مواصلات عامة"],["mixed","Mixed","متنوع"]].map(([v,en,a])=><option key={v} value={v}>{t(en,a)}</option>)}</select></label>
                        <button className="wide solid yp-generate" type="submit"><Sparkles size={20}/>{busy?t("Building your plan…","جاري ترتيب طشتك…"):challenge?t("Build my budget plan","رتب طشتي حسب الميزانية"):t("Build my weather-aware plan","رتّب طشتي حسب الطقس")}<ArrowRight size={19} className="yp-direction"/></button>
                        <small className="wide yp-note">{t("Up to 10 plans a day. Generated suggestions use available catalog activities. Avoid sharing personal details.","حتى ١٠ خطط باليوم. الاقتراحات مبنية على الأنشطة المتاحة. تجنب مشاركة بيانات شخصية.")}</small>
                    </fieldset>
                </form>:options.status==="loading"?<p role="status">{t("Loading locations…","جارٍ تحميل المناطق…")}</p>:<button onClick={options.refresh}>{t("Retry loading locations","إعادة تحميل المناطق")}</button>}
            </section>
            <section className="yp-result" ref={result} tabIndex={-1} aria-live="polite" aria-busy={busy}>
                <div className="yp-panel-heading"><div><h2>{t("Your itinerary","برنامج الطشة")}</h2><p>{t("Real activities, clear group costs.","أنشطة حقيقية وتكاليف واضحة للمجموعة.")}</p></div><Route size={24}/></div>
                {error&&<div className="yp-alert" role="alert">{error}</div>}
                {issue&&<div className="yp-alert"><p role="alert">{plannerProblem(issue,ar)}</p>
                    {issue.reason==="budget"&&Number.isSafeInteger(issue.minimum_group_fils)&&<><p>{t("Lowest matching group cost","أقل تكلفة مناسبة للمجموعة")}: <strong>{money(issue.minimum_group_fils/1000)}</strong></p><button type="button" onClick={()=>{setDraft(old=>({...old,budget:String(issue.minimum_group_fils/1000)}));setIssue(null);formRef.current?.querySelector('[name="budget"]')?.focus();}}>{t("Use this budget","استخدم هاي الميزانية")}</button></>}
                    {issue.suggested_date&&<button type="button" onClick={applySuggestion}>{t("Use date","استخدم تاريخ")} {date(issue.suggested_date+"T12:00:00+03:00")}</button>}
                    <Link to="/explore">{t("Explore experiences","استكشف التجارب")}</Link>
                </div>}
                {plan?<PlanResult plan={plan} labels={labels} money={money} date={date} t={t} busy={busy} run={run} onRefine={refine} language={language}/>:!issue&&!error&&<div className="yp-empty">
                    <div className="yp-empty-icon">{busy?<LoaderCircle className="yp-spin" size={36}/>:<Map size={38}/>}</div>
                    <h3>{busy?t("Finding available outings…","عم نبحث عن طشات متاحة…"):t("Your next tasha starts here","طشتك الجاية بتبلش هون")}</h3>
                    <p>{busy?challenge?t("Checking dates, capacity and prices.","عم نتحقق من المواعيد والسعة والأسعار."):t("Checking the forecast and suitable activities.","عم نتحقق من الطقس والأنشطة المناسبة."):t("Fill in your preferences and we’ll turn them into a practical itinerary.","حدد تفضيلاتك ومنحولها لبرنامج طشة عملي.")}</p>
                    {!busy&&<ul><li><CheckCircle2 size={17}/>{t("Available experiences","تجارب متاحة")}</li><li><CheckCircle2 size={17}/>{t("Group price breakdown","تفاصيل تكلفة المجموعة")}</li><li><CheckCircle2 size={17}/>{t("Save and revisit your plan","احفظ الخطة وارجعلها")}</li></ul>}
                </div>}
            </section>
        </div>
        <section id="plans" ref={list}><div className="yp-panel-heading"><div><h2>{t("My plans","خططي")}</h2><p>{t("Revisit your generated and saved outings.","ارجع لخططك والطشات اللي حفظتها.")}</p></div><Bookmark size={24}/></div>
        {history===false?<button onClick={()=>refresh(page)}>{t("Retry","حاول مرة ثانية")}</button>:!history?<p role="status">{t("Loading…","جارٍ التحميل…")}</p>:<>
        {!history.data.length&&<p>{t("No plans yet.","لسا ما عندك خطط.")}</p>}
        {history.data.map(x=><div key={x.id} className="yp-row yp-entry"><span>{x.is_saved?"★ ":""}{labels.get(String(x.location_id))||x.title} · {date(x.starts_at)} <small>{x.plan_type==="budget_challenge"?t("Budget challenge","تحدي الميزانية"):t("Real-Time Weather-Adaptive Planning","التخطيط الذكي حسب الطقس")}</small></span><strong>{money(x.estimated_total)}</strong><button disabled={busy} onClick={()=>run("open",x.id)}>{t("Open plan","افتح الخطة")}</button></div>)}
        {history.last_page>1&&<div className="yp-row"><button disabled={busy||page===1} onClick={()=>refresh(page-1)}>{t("Back","السابق")}</button>{page} / {history.last_page}<button disabled={busy||page>=history.last_page} onClick={()=>refresh(page+1)}>{t("Next","التالي")}</button></div>}</>}
        </section>
        </div>
    </>;
}

function PlanResult({plan,labels,money,date,t,busy,run,onRefine,language}) {
    const costs=planBreakdown(plan);
    return <>
        <div className="yp-plan-meta"><span><MapPin size={17}/>{labels.get(String(plan.location_id))||plan.title}</span><span><CalendarDays size={17}/>{date(plan.starts_at)}</span><span><Users size={17}/>{plan.participants_count} {t("people","أشخاص")}</span></div>
        <WeatherPlanSummary key={plan.id} plan={plan} language={language} busy={busy} onRefine={onRefine}/>
        <div className="yp-bill">
            <div className="yp-total"><div><small>{t("Estimated group total","التكلفة التقديرية للمجموعة")}</small><strong>{money(costs.total)}</strong></div>{costs.balance!==null&&<span className={costs.balance>=0?"yp-fit":"yp-over"}>{costs.balance>=0?t("Within budget","ضمن الميزانية"):t("Over budget","فوق الميزانية")}</span>}</div>
            {costs.percent!==null&&<><progress max="100" value={costs.percent} aria-label={t("Budget used","الميزانية المستخدمة")}/><div className="yp-cost-row"><span>{t("Group budget","ميزانية المجموعة")}</span><b>{money(plan.budget)}</b></div></>}
            <div className="yp-cost-row"><span>{t("Activities","الأنشطة")}</span><b>{money(costs.activities)}</b></div>
            <div className="yp-cost-row"><span>{t("Transportation estimate","تقدير المواصلات")}</span><b>{costs.travel===null?t("Not included","غير مشمول"):money(costs.travel)}</b></div>
            {costs.balance!==null&&<div className="yp-cost-row yp-balance"><span>{t("Remaining budget","المتبقي من الميزانية")}</span><b>{money(costs.balance)}</b></div>}
        </div>
        <p className="yp-note yp-engine">{plan.preferences_snapshot?.engine==="hybrid_gemini_v1"?t("Hybrid AI Planner — personalized itinerary.","مخطط رحلة ذكي ومخصص."):plan.preferences_snapshot?.engine==="gemini_v1"?t("AI-assisted selection from the available catalog.","اختيار بمساعدة الذكاء الاصطناعي من التجارب المتاحة."):t("Selected from the available catalog.","اختيار من التجارب المتاحة.")}</p>
        <h3 className="yp-itinerary-title">{t("Your stops","محطات طشتك")} <span>{(plan.primary_items||[]).length}</span></h3>
        <ol className="yp-timeline">{(plan.primary_items||[]).map((x,index)=><li className="yp-stop" key={x.id}><span className="yp-stop-number">{index+1}</span><div className="yp-stop-card"><small><Clock3 size={14}/>{date(x.starts_at,true)} – {date(x.ends_at,true)}</small><div className="yp-stop-title"><strong>{x.title}</strong><b>{money(x.estimated_cost)}</b></div>
{x.source==="external" ? (
    <div className="yp-external-details">
        <small style={{color:"#16794b",fontWeight:600}}>
            {t("AI Suggestion","اقتراح الذكاء الاصطناعي")}
            {" · "}
            {t("Estimated price","سعر تقديري")}
        </small>
        {x.external_location&&<p>{x.external_location}</p>}
        {x.description&&<p>{x.description}</p>}
        {x.recommendation_reason&&<small>{x.recommendation_reason}</small>}
        <small className="yp-note">
            {t("Verify opening hours, location and actual prices before visiting.","تحقق من الموقع وساعات العمل والأسعار قبل الزيارة.")}
        </small>
    </div>
) : (
    <small style={{color:"#16794b",fontWeight:600}}>
        {t("Ylla Tasha Experience","تجربة من يلا طشة")}
    </small>
)}
{x.source!=="external"&&x.service_id&&<Link to={"/experiences/"+x.service_id}>{t("View experience & book","شوف التجربة واحجز")} <ArrowRight size={15} className="yp-direction"/></Link>}</div></li>)}</ol>
        <p className="yp-note">{costs.travel===null?t("Transportation is excluded. Prices are estimates; confirm availability before booking.","المواصلات غير مشمولة. الأسعار تقديرية؛ تأكد من التوفر قبل الحجز."):t("Transportation uses your estimate, not a live quote. Confirm prices and availability before booking.","المواصلات حسب تقديرك وليست تسعيرة مباشرة. تأكد من الأسعار والتوفر قبل الحجز.")}</p>
        <div className="yp-actions">
            {plan.status==="generated"&&<button disabled={busy} className="solid" onClick={()=>run("save",plan.id,{is_saved:!plan.is_saved})}><Bookmark size={18}/>{plan.is_saved?t("Unsave","إلغاء الحفظ"):t("Save plan","احفظ الخطة")}</button>}
            <button disabled={busy} onClick={onRefine}><Pencil size={17}/>{t("Refine plan","عدّل الخطة")}</button>
            <button disabled={busy} onClick={()=>{if(window.confirm(t("Delete this plan from history?","حذف الخطة من السجل؟")))run("remove",plan.id);}} aria-label={t("Delete plan","حذف الخطة")}><Trash2 size={18}/></button>
        </div>
        <small className="yp-note">{t("A plan is not a reservation. Book each experience separately.","الخطة مش حجز. احجز كل تجربة بشكل منفصل.")}</small>
    </>;
}
