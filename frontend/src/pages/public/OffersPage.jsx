// YLLA_GOVERNORATES_ONLY_V1
import {useEffect,useRef,useState} from "react";
import {Link,useSearchParams,useOutletContext} from "react-router-dom";
import {Tag} from "lucide-react";
import SponsoredPlacements from "../../components/public/SponsoredPlacements";
import { offerAdPlacement } from "../../utils/sponsoredPlacements.mjs";
import api from "../../services/api";
import useTripData from "../../hooks/useTripData";
import {homeLocationLabels,governorateLocations,governorateLocationId} from "../../utils/homeThemeRules.mjs";
import {offerQuery,visibleDeal} from "../../utils/promotions.mjs";
import "../../styles/public/pages/offers.css";

const cash=n=>"JOD "+(Number(n)/1000).toFixed(3);
function Terms({deal,ar,close}){
    const dialog=useRef(null);
    useEffect(()=>{const el=dialog.current;el.showModal();return ()=>el.close();},[]);
    return <dialog ref={dialog} aria-labelledby="offer-title" onCancel={close}>
        <h2 id="offer-title">{ar?deal.title_ar||deal.title_en:deal.title_en}</h2>
        <p>{ar?deal.description_ar||deal.description_en:deal.description_en}</p>
        <p>{ar?"الحد الأدنى للكمية":"Minimum quantity"} · {deal.minimum_quantity}</p>
        <strong dir="ltr">{cash(deal.final_fils)}</strong>
        <p>{ar?"السعر تقديري للحد الأدنى. السعر النهائي حسب الموعد والتوفر وصلاحية العرض عند الحجز.":"Estimate for the minimum quantity. Slot price, availability and offer eligibility are verified at checkout."}</p>
        <div className="tabs"><Link className="primary" to={"/experiences/"+deal.experience.id+"?offer="+deal.id+"&min="+deal.minimum_quantity}>{ar?"اختار الموعد":"Choose a time"}</Link>
        <button onClick={close}>{ar?"إغلاق":"Close"}</button></div>
    </dialog>;
}
export default function OffersPage(){
    const {language}=useOutletContext(),ar=language==="ar",t=(en,a)=>ar?a:en;
    const [params,setParams]=useSearchParams();
    const options=useTripData("options"),locations=options.data?.locations||[],categories=options.data?.categories||[];
    const governorates=governorateLocations(locations);
    const labels=homeLocationLabels(governorates,language);
    const selectedGovernorate=governorateLocationId(locations,params.get("location_id")||"");
    const requestParams=new URLSearchParams(params);
    if(options.status==="ready"&&params.has("location_id")){if(selectedGovernorate)requestParams.set("location_id",selectedGovernorate);else requestParams.delete("location_id");}
    const key=offerQuery(requestParams);
    const [result,setResult]=useState(null),[selected,select]=useState(null),[version,retry]=useState(0);
    const [now,tick]=useState(()=>Date.now());
    useEffect(()=>{
        const controller=new AbortController();
        const timer=setTimeout(()=>{
            api.get("/api/discovery/offers?"+key,{signal:controller.signal}).then(({data})=>{
                if(!Array.isArray(data?.data?.data))throw new Error("Invalid offers");
                if(!controller.signal.aborted){tick(Date.now());setResult({key,page:data.data});}
            }).catch(()=>{if(!controller.signal.aborted)setResult({key,error:true});});
        },220);
        return ()=>{clearTimeout(timer);controller.abort();};
    },[key,version]);
    useEffect(()=>{const timer=setInterval(()=>tick(Date.now()),1000);return ()=>clearInterval(timer);},[]);
    function update(field,value){
        const next=new URLSearchParams(params);
        next.delete("page");next.delete("offer_id");
        if(field==="page"&&params.has("offer_id"))next.set("offer_id",params.get("offer_id"));
        if(value)next.set(field,value);else next.delete(field);
        setParams(next,{replace:field==="q"});
    }
    const current=result?.key===key?result:null,page=current?.page;
    const rows=page?.data.filter(d=>visibleDeal(d,now))||[];
    const name=x=>ar?x?.name_ar||x?.name_en:x?.name_en||x?.name_ar;
    return <div className="yt-deals">
        <section className="hero"><div className="yt-deals-hero-inner"><small>{t("LOCAL OFFERS","عروض محلية")}</small>
        <h1>{t("More outings. Less spending.","طشات أكثر، بتكلفة أقل.")}</h1>
        <p>{t("Discover local deals for your next great outing in Jordan.","اكتشف عروض الطشات المحلية في الأردن.")}</p></div></section>
        <div className="yt-deals-content">
        {offerAdPlacement(params)&&<SponsoredPlacements placement="sponsored_offer" language={language} limit={2}/>}
        <h2>{t("Find your next deal","اكتشف عرضك القادم")}</h2>
        <div className="filters">
        <input type="search" aria-label={t("Search offers","ابحث عن عرض")} maxLength={100} placeholder={t("Search offers","ابحث عن عرض")} value={params.get("q")||""} onChange={e=>update("q",e.target.value)}/>
        <select aria-label={t("Location","المنطقة")} value={selectedGovernorate} onChange={e=>update("location_id",e.target.value)}><option value="">{t("All locations","كل المناطق")}</option>
        {governorates.map(x=><option key={x.id} value={x.id}>{labels.get(String(x.id))||name(x)}</option>)}</select>
        <select aria-label={t("Sort","الترتيب")} value={params.get("sort")||""} onChange={e=>update("sort",e.target.value)}><option value="">{t("Ending soon","الأقرب انتهاءً")}</option><option value="price_asc">{t("Lowest price","الأقل سعراً")}</option><option value="discount">{t("Highest discount","أعلى نسبة خصم")}</option></select></div>
        <div className="tabs"><button aria-pressed={!params.has("category_id")&&!params.has("offer_id")} onClick={()=>setParams({})}>{t("All offers","كل العروض")}</button>
        {categories.filter(x=>!x.parent_id).map(x=><button key={x.id} aria-pressed={params.get("category_id")===String(x.id)} onClick={()=>update("category_id",x.id)}>{name(x)}</button>)}</div>
        {options.status==="error"&&<button onClick={options.refresh}>{t("Retry filters","إعادة تحميل الفلاتر")}</button>}
        <p role="status">{!current?t("Loading offers…","تحميل العروض…"):current.error?t("Could not load offers.","تعذّر تحميل العروض."):rows.length?t("Matching experiences","التجارب المطابقة")+" · "+page.total:t("No matching offers. Try changing your filters.","ما في عروض مطابقة. جرّب تغيير الفلاتر.")}</p>
        {current?.error&&<button onClick={()=>{setResult(null);retry(x=>x+1);}}>{t("Retry","حاول مجدداً")}</button>}
        <div className="grid">{rows.map(d=><article className="card" key={d.id+"-"+d.experience.id}>
            <div className="visual"><Tag size={42} aria-hidden="true"/><span className="discount" dir="ltr">−{d.discount_type==="percentage"?Number(d.discount_value)+"%":cash(Math.round(Number(d.discount_value)*1000))}</span></div>
            <div className="content"><small>{name(d.experience.business?.location)} · {name(d.experience.business)}</small>
            <h3>{ar?d.title_ar||d.title_en:d.title_en}</h3><p>{name(d.experience)}</p>
            <small>{t("Base estimate for","تقدير أساسي للكمية")} × {d.minimum_quantity}</small>
            <div><b className="price" dir="ltr">{cash(d.final_fils)}</b> <del dir="ltr">{cash(d.original_fils)}</del></div>
            <p><small>{t("Ends","ينتهي")} · {new Date(d.ends_at).toLocaleString(ar?"ar-JO":"en-GB",{timeZone:"Asia/Amman",dateStyle:"medium",timeStyle:"short"})}</small></p>
            <button className="primary" onClick={()=>select(d)}>{t("View offer","تفاصيل العرض")}</button></div></article>)}</div>
        {page?.last_page>1&&<div className="filters"><button disabled={page.current_page<=1} onClick={()=>update("page",page.current_page-1)}>{t("Previous","السابق")}</button>{page.current_page} / {page.last_page}<button disabled={page.current_page>=page.last_page} onClick={()=>update("page",page.current_page+1)}>{t("Next","التالي")}</button></div>}
        <section className="notice"><h2>{t("How it works","كيف تعمل العروض؟")}</h2><p>{t("Review the terms, choose an available time and confirm your discount before booking.","راجع الشروط، اختار موعد متاح وتأكد من الخصم قبل تأكيد الحجز.")}</p></section>
        {selected&&visibleDeal(selected,now)&&<Terms deal={selected} ar={ar} close={()=>select(null)}/>}
        </div>
    </div>;
}
