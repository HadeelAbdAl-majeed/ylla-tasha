import { useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Clock, Star, ArrowRight } from "lucide-react";
import { resolveMedia } from "../../../utils/discoveryMedia";
import { exploreCardFacts } from "../../../utils/explorePresentation.mjs";
import { formatFils, pricingUnit } from "../../../utils/experienceDetailsRules.mjs";
import { activityPath, outingLocation } from "../../../utils/unifiedOutingRules.mjs";
import FavoriteButton from "../favorites/FavoriteButton";

function Thumbnail({src,alt,category}) {
    const [failed,setFailed]=useState(false);
    return <div className={`yt-mega-explore-thumb ${!src||failed?"yt-mega-explore-category":""}`}>
        {src&&!failed ? <img src={src} alt={alt} loading="lazy" decoding="async" onError={()=>setFailed(true)}/> : <span>{category}</span>}
    </div>;
}
export default function OutingCard({ item, language, date, favorite, returnTo, locations=[] }) {
    const ar=language==="ar", t=(en,a)=>ar?a:en;
    const nameFor=o=>ar?o?.name_ar||o?.name_en:o?.name_en||o?.name_ar;
    const name=nameFor(item)||t("Outing","طشة");
    const category=nameFor(item.category)||t("Activity","نشاط");
    const loc=outingLocation(item,locations,language);
    const booking=item.kind==="booking";
    const src=resolveMedia(item.primary_media);
    const alt=(ar?item.primary_media?.alt_text_ar:item.primary_media?.alt_text_en)||name;
    const {price,rating,from}=exploreCardFacts(item);
    const path=activityPath(item,date);
    const state={returnTo};
    return <article className="yt-mega-explore-card yt-outing-post">
        <div className="yt-mega-explore-card-media">
            <Link to={path} state={state} aria-label={name}><Thumbnail key={src||"none"} src={src} alt={alt} category={category}/></Link>
            {item.venuePhoto&&<span className="yt-outing-photo-label">{t("Venue photo","صورة الموقع")}</span>}
            {rating&&<span className="yt-mega-explore-rating"><Star size={13} fill="currentColor" aria-hidden="true"/>{rating.score.toFixed(1)}</span>}
            <div className="yt-mega-explore-favorite"><FavoriteButton favorite={favorite} id={item.id} name={name} language={language}/></div>
        </div>
        <div className="yt-mega-explore-card-body">
            <p className="yt-mega-explore-category-label">{category}</p>
            <h3><Link to={path} state={state}>{name}</Link></h3>
            <div className="yt-mega-explore-card-meta">
                {loc&&<span><MapPin size={14} aria-hidden="true"/>{loc}</span>}
                {booking&&Number(item.duration_minutes)>0&&<span><Clock size={14} aria-hidden="true"/>{item.duration_minutes} {t("min","دقيقة")}</span>}
            </div>
            <div className="yt-mega-explore-card-bottom">
                {booking&&price!==null ? <div className="yt-mega-explore-price"><strong>{from?t("From ","ابتداءً من "):""}{price===0?t("Free","مجاني"):formatFils(price,language)}</strong><small> / {pricingUnit(item.pricing_unit,ar)}</small></div> :
                    <span className="yt-outing-visit-status">{booking?t("Check current price","تحقق من السعر"):null}</span>}
                <Link className="yt-mega-explore-details" to={path} state={state}>{booking?t("Check availability","تحقق من الحجز"):t("Explore","استكشف")}<ArrowRight size={14} aria-hidden="true"/></Link>
            </div>
        </div>
    </article>;
}
