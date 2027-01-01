import DestinationJourney from "../../components/public/destinations/DestinationJourney";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play, MapPin } from "lucide-react";
import { getDiscoveryLocations } from "../../services/discoveryService";
import { destinationGovernorates } from "../../utils/governoratePhotos.mjs";
import "../../styles/public/pages/places.css";

const tr = (ar,en,arabic) => ar ? arabic : en;
const wrap = (value,total) => (value % total + total) % total;
const INTERVAL = 6500;

function useDestinations() {
    const [result, setResult] = useState({ status: "loading", items: [] });
    const [version, setVersion] = useState(0);
    useEffect(() => {
        const controller = new AbortController();
        getDiscoveryLocations(controller.signal).then(locations => {
            if (!controller.signal.aborted) setResult({ status: "ready", items: destinationGovernorates(locations) });
        }).catch(() => {
            if (!controller.signal.aborted) setResult({ status: "error", items: [] });
        });
        return () => controller.abort();
    }, [version]);
    return { ...result, retry: () => { setResult({status:"loading",items:[]}); setVersion(n=>n+1); } };
}

function DestinationShowcase({items,ar}) {
    const [slide,setSlide] = useState({index:0,previous:0,opening:null,serial:0});
    const [playing,setPlaying] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const [hovered,setHovered] = useState(false);
    const [visible,setVisible] = useState(!document.hidden);
    const [focused,setFocused] = useState(false);
    const stage = useRef(null);
    const titleRef = useRef(null);
    const focusTitle = useRef(false);
    const total = items.length;
    const current = items[slide.index];
    const {location,photo} = current;
    const active = tr(ar,location.name_en,location.name_ar||location.name_en);
    const upcoming = Array.from({length:Math.min(3,total-1)},(_,i)=>wrap(slide.index+i+1,total));
    const running = playing && !hovered && !focused && visible && total>1;

    const go = useCallback((target,manual=false,focus=false) => {
        if (manual) setPlaying(false);
        const next = wrap(target,total);
        if(next===slide.index) return;
        const container = stage.current;
        const card = container?.querySelector(`[data-destination-index="${next}"]`);
        let opening = null;
        if (container && card && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            const bounds = container.getBoundingClientRect();
            const rect = card.getBoundingClientRect();
            if(rect.width>0 && rect.height>0) opening = {
                "--yt-open-left": `${rect.left-bounds.left}px`,
                "--yt-open-top": `${rect.top-bounds.top}px`,
                "--yt-open-width": `${rect.width}px`,
                "--yt-open-height": `${rect.height}px`,
            };
        }
        focusTitle.current = focus;
        setSlide(old=>({index:next,previous:old.index,opening,serial:old.serial+1}));
    },[slide.index,total]);

    useEffect(()=>{
        const media=window.matchMedia("(prefers-reduced-motion: reduce)");
        const change=()=>{if(media.matches)setPlaying(false);};
        const visibility=()=>setVisible(!document.hidden);
        media.addEventListener("change",change);
        document.addEventListener("visibilitychange",visibility);
        return ()=>{media.removeEventListener("change",change);document.removeEventListener("visibilitychange",visibility);};
    },[]);
    useEffect(()=>{
        if(!running)return;
        const timer=window.setTimeout(()=>go(slide.index+1),INTERVAL);
        return ()=>window.clearTimeout(timer);
    },[running,slide.index,go]);
    useEffect(()=>{
        if(!focusTitle.current)return;
        focusTitle.current=false;
        titleRef.current?.focus({preventScroll:true});
    },[slide.serial]);

    function onKey(event) {
        if(event.target.tagName==="SELECT"||event.altKey||event.ctrlKey||event.metaKey)return;
        if(event.key==="ArrowRight"||event.key==="ArrowLeft"){
            event.preventDefault();
            go(slide.index+((event.key==="ArrowRight")!==ar?1:-1),true);
        }
    }

    return <section className="yt-destination-stage" ref={stage} aria-label={tr(ar,"Discover Jordan's governorates","اكتشف محافظات الأردن")} onKeyDown={onKey} onFocusCapture={()=>setFocused(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false);}}>
        <div className="yt-destination-backdrop" aria-hidden="true">
            <img src={items[slide.previous].photo.image} alt="" className="yt-destination-base-image"/>
            <div key={slide.serial} className={`yt-destination-opening-image ${slide.opening?"is-card-opening":"is-fading"}`} style={slide.opening||undefined}>
                <img src={photo.image} alt="" fetchPriority="high" decoding="async"/>
            </div>
        </div>
        <div className="yt-destination-shade" aria-hidden="true"/>
        <div className="yt-destination-stage-inner">
            <div className="yt-destination-copy" key={slide.serial} aria-live="off">
                <nav aria-label={tr(ar,"Breadcrumb","مسار التنقل")} className="yt-destination-path"><Link to="/">{tr(ar,"Home","الرئيسية")}</Link><ChevronRight size={14} aria-hidden="true"/><span aria-current="page">{tr(ar,"Destinations","الوجهات")}</span></nav>
                <p className="yt-destination-landmark"><MapPin size={18} aria-hidden="true"/>{tr(ar,photo.landmarkEn,photo.landmarkAr)}</p>
                <h1 ref={titleRef} tabIndex={-1}>{active}</h1>
                <p className="yt-destination-description">{tr(ar,"Choose a governorate to find activities and book your next outing.","اختر المحافظة واستكشف الطلعات واحجز تجربتك القادمة.")}</p>
                <div className="yt-destination-stage-actions">
                    <Link className="yt-destination-explore" to={`/explore?location_id=${location.id}`}>{tr(ar,`Explore ${active}`,`استكشف ${active}`)} <ArrowRight size={19} aria-hidden="true"/></Link>
                    <Link className="yt-destination-all" to="/explore">{tr(ar,"Explore all","استكشف الكل")}</Link>
                </div>
            </div>
            <div className="yt-destination-selector" onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)}>
                <label className="yt-destination-select">{tr(ar,"Governorate","المحافظة")}
                    <select value={slide.index} onChange={e=>go(Number(e.target.value),true)}>
                        {items.map(({location},i)=><option key={location.id} value={i}>{tr(ar,location.name_en,location.name_ar||location.name_en)}</option>)}
                    </select>
                </label>
                <div className="yt-destination-previews" key={slide.serial}>
                    {upcoming.map(index=>{
                        const {location,photo}=items[index];
                        return <button type="button" className="yt-destination-preview" key={location.id} data-destination-index={index} onClick={()=>go(index,true,true)} aria-label={tr(ar,`Show ${location.name_en}`,`عرض ${location.name_ar||location.name_en}`)}>
                            <img src={photo.image} alt="" decoding="async"/>
                            <span><small>{tr(ar,photo.landmarkEn,photo.landmarkAr)}</small><strong>{tr(ar,location.name_en,location.name_ar||location.name_en)}</strong></span>
                        </button>;
                    })}
                </div>
                <div className="yt-destination-controls">
                    <button type="button" onClick={()=>go(slide.index-1,true)} disabled={total<2} aria-label={tr(ar,"Previous destination","الوجهة السابقة")}><ChevronLeft aria-hidden="true" size={22}/></button>
                    <button type="button" onClick={()=>go(slide.index+1,true)} disabled={total<2} aria-label={tr(ar,"Next destination","الوجهة التالية")}><ChevronRight aria-hidden="true" size={22}/></button>
                    <button type="button" onClick={()=>{setPlaying(v=>!v);setHovered(false);setFocused(false);}} disabled={total<2} aria-label={playing?tr(ar,"Pause slideshow","إيقاف العرض التلقائي"):tr(ar,"Play slideshow","تشغيل العرض التلقائي")}>{playing?<Pause size={19} aria-hidden="true"/>:<Play size={19} aria-hidden="true"/>}</button>
                    <div className="yt-destination-timer" aria-hidden="true"><span key={`${slide.serial}-${running}`} className={running?"is-running":""}/></div>
                    <span className="yt-destination-count" aria-label={tr(ar,`Destination ${slide.index+1} of ${total}`,`الوجهة ${slide.index+1} من ${total}`)}>{String(slide.index+1).padStart(2,"0")} <small>/ {String(total).padStart(2,"0")}</small></span>
                </div>
            </div>
        </div>
        <p className="yt-destination-credit"><a href={photo.source} target="_blank" rel="noreferrer">{photo.artist}</a> · <a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license}</a></p>
    </section>;
}

export default function PlacesPage() {
    const {language}=useOutletContext(),ar=language==="ar";
    const result=useDestinations();
    if(result.status==="ready"&&result.items.length) return (
        <>
            <DestinationShowcase items={result.items} ar={ar}/>
            <div className="yt-destination-journey-wrap">
                <DestinationJourney language={language} locations={result.items.map(item => item.location)} />
            </div>
        </>
    );
    return <div className="yt-places yt-destinations yt-governorate-destinations">
        <nav className="yt-place-breadcrumb" aria-label={tr(ar,"Breadcrumb","مسار التنقل")}><Link to="/">{tr(ar,"Home","الرئيسية")}</Link><ChevronRight size={14} aria-hidden="true"/><span aria-current="page">{tr(ar,"Destinations","الوجهات")}</span></nav>
        <header className="yt-place-intro"><div><h1>{tr(ar,"Discover Jordan","اكتشف الأردن")}</h1><p>{tr(ar,"Choose a governorate to find activities and book your next outing.","اختر المحافظة واستكشف الطلعات واحجز تجربتك القادمة.")}</p></div><Link className="yt-place-secondary" to="/explore">{tr(ar,"Explore all","استكشف الكل")}<ArrowRight size={16} aria-hidden="true"/></Link></header>
        {result.status==="loading"?<p role="status">{tr(ar,"Loading destinations…","جاري تحميل الوجهات…")}</p>:result.status==="error"?<p role="alert">{tr(ar,"Unable to load destinations.","تعذر تحميل الوجهات.")} <button onClick={result.retry}>{tr(ar,"Retry","حاول مجدداً")}</button></p>:<p className="yt-place-empty">{tr(ar,"No destinations available.","لا توجد وجهات متاحة.")}</p>}
    </div>;
}
