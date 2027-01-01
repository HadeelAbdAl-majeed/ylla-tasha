import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, MapPin, Users } from "lucide-react";
import ReportButton from "../reports/ReportButton";
import { preferenceLabels } from "../../../utils/goWithMeRules.mjs";
import FavoriteButton from "../favorites/FavoriteButton";
import { formatFils, priceInFils } from "../../../utils/experienceDetailsRules.mjs";
import { resolveMedia } from "../../../utils/discoveryMedia";
import "../../../styles/public/pages/group-outings.css";

const labels={open:["Open","مفتوحة"],full:["Full","ممتلئة"],completed:["Completed","مكتملة"],cancelled:["Cancelled","ملغاة"],pending:["Request pending","بانتظار الموافقة"],accepted:["Accepted","مقبول"],rejected:["Declined","مرفوض"],withdrawn:["Withdrawn","منسحب"]};
export function TripBadge({status,ar}) {
    return <span className={`yt-trip-badge status-${status}`}>{labels[status]?.[ar?1:0] || (ar?"غير معروف":"Unknown")}</span>;
}
export function TripDate({value,ar}) {
    const d=new Date(value);
    return value&&Number.isFinite(d.getTime())?new Intl.DateTimeFormat(ar?"ar-JO":"en-JO",{timeZone:"Asia/Amman",dateStyle:"medium",timeStyle:"short"}).format(d):"—";
}
export function TripPrice({trip,ar}) {
    const price=priceInFils(trip.estimated_cost);
    return <div className="yt-trip-price"><strong>{price===null?"—":formatFils(price,ar?"ar":"en")}</strong><small>{trip.cost_basis==="per_person"?(ar?"تقدير لكل شخص":"Estimate per person"):trip.cost_basis==="shared_total"?(ar?"إجمالي مشترك تقديري":"Estimated shared total"):(ar?"تكلفة تقديرية":"Estimated cost")}</small></div>;
}
export function TripCapacity({trip,ar}) {
    const total=Number(trip.max_participants),left=Number(trip.remaining_seats),used=total-left;
    return <div className="yt-trip-capacity"><div><span>{used} / {total} {ar?"مقبولين":"accepted"}</span><b>{left} {ar?"مقاعد متبقية":"spots left"}</b></div>
        <progress max={total} value={used} aria-label={ar?"المقاعد المقبولة":"Accepted participants"} /></div>;
}
export function TripImage({trip,ar}) {
    const [failed,setFailed]=useState(false);
    const src=resolveMedia(trip.primary_media);
    return <div className="yt-trip-mark">{src&&!failed?<img src={src} alt={(ar?trip.primary_media?.alt_text_ar:trip.primary_media?.alt_text_en)||""} loading="lazy" onError={()=>setFailed(true)}/>:<Users size={27} aria-hidden="true"/>}</div>;
}
export function TripCard({trip,language,favorite,community=false}) {
    const ar=language==="ar", loc=ar?trip.location?.name_ar||trip.location?.name_en:trip.location?.name_en||trip.location?.name_ar;
    const cat=ar?trip.category?.name_ar||trip.category?.name_en:trip.category?.name_en||trip.category?.name_ar;
    const organizer=trip.organizer?.first_name||"";
    if(community)return <article className="gwm-buddy-card">
        <div className="gwm-card-person"><div className="gwm-avatar">{organizer?organizer.slice(0,1).toUpperCase():<Users size={21}/>}</div><div><b>{organizer||(ar?"منظم الطلعة":"Outing organizer")}</b><small>{trip.approved_provider?(ar?"مقدم خدمة معتمد":"Approved provider"):(ar?"طلعة ينظمها عضو":"Member-organized outing")}</small></div><FavoriteButton favorite={favorite} id={trip.id} name={trip.title} language={language}/></div>
        <div className="gwm-buddy-title"><small>{cat||(ar?"طلعة جماعية":"Community outing")}</small><h3><Link to={"/outings/"+trip.id}>{trip.title}</Link></h3></div>
        <div className="yt-trip-meta"><span><CalendarDays size={16}/><TripDate value={trip.starts_at} ar={ar}/></span><span><MapPin size={16}/>{loc}{loc&&trip.meeting_point?" · ":""}{trip.meeting_point}</span></div>
        <div className="gwm-chips">{preferenceLabels(trip,ar).map(label=><span key={label}>{label}</span>)}</div>
        <TripCapacity trip={trip} ar={ar}/>
        <div className="yt-trip-foot"><TripPrice trip={trip} ar={ar}/><Link className="yt-trip-button compact" to={"/outings/"+trip.id}>{ar?"تفاصيل وطلب انضمام":"Details & join"}<ArrowRight size={15}/></Link></div>
        <div className="gwm-card-report"><ReportButton ar={ar} type="trip" id={trip.id} name={trip.title} label={ar?"إبلاغ":"Report"}/></div>
    </article>;
    return <article className="yt-trip-card"><div className="yt-trip-card-top"><TripImage key={resolveMedia(trip.primary_media)||"empty"} trip={trip} ar={ar}/>
        <div><small>{cat||(ar?"طلعة جماعية":"Group outing")}</small><h3><Link to={`/outings/${trip.id}`}>{trip.title}</Link></h3></div>
        <FavoriteButton favorite={favorite} id={trip.id} name={trip.title} language={language}/></div>
        <div className="yt-trip-meta">{loc&&<span><MapPin size={17} aria-hidden="true"/>{loc}</span>}<span><CalendarDays size={17} aria-hidden="true"/><TripDate value={trip.starts_at} ar={ar}/></span>
            {organizer&&<span><Users size={17} aria-hidden="true"/>{ar?"المنظم:":"Hosted by"} {organizer}</span>}</div>
        <TripCapacity trip={trip} ar={ar}/><div className="yt-trip-foot"><TripPrice trip={trip} ar={ar}/>
            <Link className="yt-trip-button outline compact" to={`/outings/${trip.id}`}>{ar?"عرض الطلعة":"View outing"} <ArrowRight size={16} aria-hidden="true"/></Link></div></article>;
}
export function TripLoad({state,ar}) {
    return <div className="yt-trip-empty" role={state.status==="loading"?"status":"alert"}>
        <p>{state.status==="loading"?ar?"جاري التحميل…":"Loading outings…":state.status==="missing"?ar?"هذه الطلعة غير متاحة.":"This outing is unavailable.":ar?"تعذر تحميل البيانات.":"Unable to load the data."}</p>
        {state.status==="error"&&<button type="button" className="yt-trip-button outline" onClick={state.refresh}>{ar?"إعادة المحاولة":"Retry"}</button>}
    </div>;
}
export function TripPagination({data,page,ar,to}) {
    return (data.lastPage>1||page>1)&&<nav className="yt-trip-pagination" aria-label={ar?"الصفحات":"Pages"}>
        {page>1&&<Link className="yt-trip-button outline compact" to={to(Math.max(1,Math.min(page-1,data.lastPage)))}>{ar?"السابق":"Previous"}</Link>}
        <span>{ar?"الصفحة":"Page"} {page} / {data.lastPage}</span>{page<data.lastPage&&<Link className="yt-trip-button outline compact" to={to(page+1)}>{ar?"التالي":"Next"}</Link>}</nav>;
}
