import {useEffect,useState} from "react";
import {CloudRain,CloudSun,RefreshCw,Wind,AlertTriangle,Thermometer,CalendarClock,ArrowRight} from "lucide-react";
import api from "../../../services/api";
import {stopForecast,weatherRequest,weatherWarnings} from "../../../utils/weatherPlanner.mjs";
import "./weather-planner.css";

const reasonText = (reason,t) => ({
    heat:t("High heat","حرارة مرتفعة"),
    cold:t("Cold conditions","برودة"),
    precipitation:t("Rain / precipitation","هطول محتمل"),
    wind:t("Strong gusts","هبات رياح قوية"),
    visibility_storm:t("Low visibility / storms","ضباب أو عواصف"),
})[reason] || reason;
const temperature = (min,max) => min===max ? `${min}°C` : `${min}–${max}°C`;
const time = (value,language) => new Date(value).toLocaleTimeString(language==="ar"?"ar-JO":"en-GB",{timeZone:"Asia/Amman",hour:"2-digit",minute:"2-digit"});
const weatherProblem = (status,t) => status==="outside_range"
    ? t("Forecasts are available for the next 16 calendar days only. Choose a nearer date.","التوقعات متاحة لـ ١٦ يومًا فقط. اختر تاريخًا أقرب.")
    : status==="location_required"
    ? t("Choose a city or area with a weather location.","اختر مدينة أو منطقة يمكن تحديد طقسها.")
    : t("The weather service is temporarily unavailable. Retry before generating a weather-aware plan.","خدمة الطقس غير متاحة مؤقتًا. حاول مجددًا قبل توليد خطة تعتمد على الطقس.");

async function fetchWeather(payload,signal) {
    const {data}=await api.get("/api/customer/plans/weather",{params:payload,signal,timeout:18000});
    if(data?.success!==true)throw new Error("Invalid forecast response");
    return data.data;
}

function ForecastDetails({forecast,t,language}) {
    const reasons=[...new Set(forecast.hours.flatMap(h=>h.reasons))];
    return <>
        <div className="yp-weather-metrics">
            <div><Thermometer size={17}/><small>{t("Temperature","درجة الحرارة")}</small><strong dir="ltr">{temperature(forecast.minimum_c,forecast.maximum_c)}</strong></div>
            <div><CloudRain size={17}/><small>{t("Peak rain chance","أعلى احتمال للمطر")}</small><strong dir="ltr">{forecast.max_rain_probability}%</strong></div>
            <div><Wind size={17}/><small>{t("Peak gusts","أعلى هبات")}</small><strong dir="ltr">{forecast.max_wind_gust_kmh} <small>km/h</small></strong></div>
        </div>
        <div className={reasons.length?"yp-weather-advice is-caution":"yp-weather-advice"}>
            {reasons.length?<AlertTriangle size={18}/>:<CloudSun size={18}/>}
            <div><strong>{reasons.length?t("Indoor alternatives for affected hours","بدائل داخلية للساعات المتأثرة"):t("Outdoor activities may fit these hours","الأجواء قد تناسب الأنشطة الخارجية")}</strong>
                <small>{reasons.length?reasons.map(r=>reasonText(r,t)).join(" · "):t("Weather can change; check local alerts before leaving.","الطقس قد يتغير؛ تحقق من التحذيرات قبل الانطلاق.")}</small>
            </div>
        </div>
        <details className="yp-weather-hours"><summary>{t("Hourly forecast","توقعات حسب الساعة")} · {forecast.hours.length} {t("hours","ساعات")}</summary>
            <div className="yp-weather-hour-list">
                {forecast.hours.map(hour=><div key={hour.time} className={hour.reasons.length?"is-caution":""}>
                    <strong>{time(hour.time,language)}</strong><span dir="ltr">{hour.temp_c}°C</span>
                    <span>{t("Feels","محسوسة")} <b dir="ltr">{hour.feels_like_c}°C</b></span>
                    {hour.reasons.length?<AlertTriangle size={14}/>:<CloudSun size={14}/>}
                </div>)}
            </div>
        </details>
        <small className="yp-weather-source">{forecast.point?.name&&<>{t("Forecast area","منطقة التوقع")}: {forecast.point.name} · </>}{t("Not a venue measurement. Updated","ليست قياسًا للموقع. تحديث")} {new Date(forecast.fetched_at).toLocaleString(language==="ar"?"ar-JO":"en-GB",{timeZone:"Asia/Amman",dateStyle:"short",timeStyle:"short"})} · <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a></small>
    </>;
}

export function WeatherPreview({locationId,day,start,end,language}) {
    const ar=language==="ar",t=(en,a)=>ar?a:en;
    const [attempt,retry]=useState(0);
    const [result,setResult]=useState(null);
    const payload=weatherRequest(locationId,day,start,end);
    const key=payload?JSON.stringify(payload)+attempt:"";
    useEffect(()=>{
        if(!key)return;
        const controller=new AbortController();
        const timer=setTimeout(()=>{
            fetchWeather(weatherRequest(locationId,day,start,end),controller.signal).then(data=>{
                if(!controller.signal.aborted)setResult({key,data});
            }).catch(()=>{
                if(!controller.signal.aborted)setResult({key,data:{status:"unavailable"}});
            });
        },400);
        return ()=>{clearTimeout(timer);controller.abort();};
    },[key,locationId,day,start,end]);
    const forecast=result?.key===key?result.data:null;
    return <div className="wide yp-weather-panel" aria-live="polite">
        <div className="yp-weather-heading"><span className="yp-weather-icon"><CloudSun size={23}/></span><div><h3>{t("Weather for your outing","طقس طشتك")}</h3><small>{t("Live API forecast · Jordan time","توقعات API مباشرة · توقيت الأردن")}</small></div>
            {payload&&<button type="button" onClick={()=>retry(x=>x+1)} aria-label={t("Refresh forecast","تحديث الطقس")} title={t("Refresh forecast","تحديث الطقس")}><RefreshCw size={17}/></button>}
        </div>
        {!payload?<p>{t("Select a location, date and valid time window to see the forecast.","حدد المنطقة والتاريخ ووقتًا صحيحًا لعرض التوقعات.")}</p>:!forecast?<p role="status">{t("Checking your forecast…","جاري فحص توقعات الطقس…")}</p>:forecast.status==="available"?<ForecastDetails forecast={forecast} t={t} language={language}/>:<p role="status">{weatherProblem(forecast.status,t)}</p>}
    </div>;
}

/** Opening a saved weather plan automatically checks current forecast; recalculation requires approval. */
export function WeatherPlanSummary({plan,language,busy,onRefine}) {
    const ar=language==="ar",t=(en,a)=>ar?a:en;
    const snapshot=plan.weather_snapshot;
    const [attempt,retry]=useState(0);
    const [result,setResult]=useState(null);
    const key=JSON.stringify([plan.id,plan.location_id,plan.starts_at,plan.ends_at,attempt]);
    useEffect(()=>{
        if(plan.plan_type!=="real_time_trip_planner")return;
        const controller=new AbortController();
        fetchWeather({location_id:plan.location_id,starts_at:plan.starts_at,ends_at:plan.ends_at},controller.signal)
            .then(data=>{if(!controller.signal.aborted)setResult({key,data});})
            .catch(()=>{if(!controller.signal.aborted)setResult({key,data:{status:"unavailable"}});});
        return ()=>controller.abort();
    },[key,plan.plan_type,plan.location_id,plan.starts_at,plan.ends_at]);
    if(plan.plan_type!=="real_time_trip_planner")return null;
    const latest=result?.key===key?result.data:null;
    const forecast=latest?.status==="available"?latest:snapshot?.status==="available"?snapshot:null;
    const affected=weatherWarnings(plan,latest);
    return <div className="yp-weather-panel yp-weather-result" aria-live="polite">
        <div className="yp-weather-heading"><span className="yp-weather-icon"><CalendarClock size={22}/></span><div><h3>{t("Weather check & Plan B","فحص الطقس والخطة البديلة")}</h3><small>{latest?.status==="available"?t("Latest area forecast","أحدث توقعات للمنطقة"):t("Forecast at generation","التوقعات وقت إنشاء الخطة")}</small></div><button disabled={busy} onClick={()=>retry(x=>x+1)} type="button" aria-label={t("Check forecast again","أعد فحص الطقس")}><RefreshCw size={17}/></button></div>
        {!latest&&<p role="status">{t("Checking for changes…","جاري فحص التغييرات…")}</p>}
        {latest&&latest.status!=="available"&&<p role="status">{weatherProblem(latest.status,t)} {forecast&&t("Showing the saved forecast only.","نعرض التوقعات المحفوظة فقط.")}</p>}
        {forecast&&<ForecastDetails forecast={forecast} t={t} language={language}/>}
        {forecast&&<div className="yp-weather-stops"><div className="yp-weather-stop-heading" role="heading" aria-level={4}>{t("Weather at each stop’s time","طقس توقيت كل محطة")}</div>
            {(plan.primary_items||[]).map(item=>{
                const info=stopForecast(forecast.hours,item.starts_at,item.ends_at);
                const environment=snapshot?.stop_environments?.[item.id];
                if(!info)return null;
                const risk=environment!=="indoor"&&info.reasons.length>0;
                return <div key={item.id} className={risk?"is-caution":""}><span>{item.title}<small>{environment==="indoor"?t("Indoor","داخلي"):environment==="outdoor"?t("Outdoor","خارجي"):t("Mixed / unconfirmed","مختلط / غير مؤكد")}{risk?" · "+t("Review this stop","راجع المحطة"):""}</small></span><strong dir="ltr">{temperature(info.min,info.max)}</strong></div>;
            })}</div>}
        {affected.length>0&&<div className="yp-weather-advice is-caution"><AlertTriangle size={18}/><div><strong>{t("Forecast may affect your itinerary","الطقس قد يؤثر على برنامجك")}</strong><small>{affected.map(item=>item.title).join("، ")}</small><button type="button" disabled={busy} onClick={onRefine}>{t("Replan with latest weather","أعد التخطيط حسب الطقس")} <ArrowRight size={15}/></button><small>{t("Review your existing preferences, then generate an alternative within the same budget. The original stays saved.","راجع تفضيلاتك ثم ولّد بديلًا بنفس الميزانية. خطتك الأصلية تبقى محفوظة.")}</small></div></div>}
        {snapshot&&<small>{plan.preferences_snapshot?.engine==="hybrid_gemini_v1"?t("Gemini used the forecast to build this plan.","تم استخدام Gemini مع توقعات الطقس لبناء الخطة."):t("Catalog activities filtered by weather rules (AI may be unavailable).","تم اختيار التجارب وفق قواعد الطقس (قد يكون الذكاء الاصطناعي غير متاح).")}</small>}
        {!snapshot&&<small>{t("This plan predates weather planning. Refine it to generate an adapted itinerary.","هذه الخطة أُنشئت قبل إضافة الطقس. عدّلها لتوليد برنامج متكيف.")}</small>}
    </div>;
}
