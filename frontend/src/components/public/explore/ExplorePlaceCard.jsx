import { useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Star } from "lucide-react";
import { resolveMedia } from "../../../utils/discoveryMedia";
import { exploreCardFacts } from "../../../utils/explorePresentation.mjs";
import FavoriteButton from "../favorites/FavoriteButton";

function PlaceThumbnail({ src, name, category }) {
    const [failed, setFailed] = useState(false);
    if (!src || failed) return <div className="yt-mega-explore-thumb yt-mega-explore-category" aria-label={category}><span>{category}</span></div>;
    return <div className="yt-mega-explore-thumb"><img src={src} alt={name} loading="lazy" decoding="async" onError={() => setFailed(true)} /></div>;
}

export default function ExplorePlaceCard({ place, language, favorite, returnTo, locations = [] }) {
    const ar = language === "ar";
    const nameFor = item => ar ? item?.name_ar || item?.name_en : item?.name_en || item?.name_ar;
    const name = nameFor(place) || (ar ? "مكان" : "Place");
    const category = nameFor(place.category) || (ar ? "مكان" : "Place");
    const locationById = new Map(locations.map(item => [String(item.id), item]));
    const area = locationById.get(String(place.location_id ?? place.location?.id)) ?? place.location;
    const governorate = locationById.get(String(area?.parent_id));
    const location = [nameFor(area), governorate && nameFor(governorate) !== nameFor(area) ? nameFor(governorate) : ""].filter(Boolean).join(ar ? "، " : ", ");
    const src = resolveMedia(place.primary_media);
    const { rating } = exploreCardFacts(place);
    const path = "/explore";
    const state = { returnTo };
    return <article className="yt-mega-explore-card">
        <div className="yt-mega-explore-card-media">
            <Link to={path} state={state} aria-label={ar ? `عرض ${name}` : `View ${name}`}>
                <PlaceThumbnail key={src || "none"} src={src} name={name} category={category} />
            </Link>
            {rating && <span className="yt-mega-explore-rating"><Star size={13} fill="currentColor" aria-hidden="true" />{rating.score.toFixed(1)}</span>}
            <div className="yt-mega-explore-favorite"><FavoriteButton favorite={favorite} id={place.id} name={name} language={language} /></div>
        </div>
        <div className="yt-mega-explore-card-body">
            <p className="yt-mega-explore-category-label">{category}</p>
            <h3><Link to={path} state={state}>{name}</Link></h3>
            <div className="yt-mega-explore-card-meta">{location && <span><MapPin size={14} aria-hidden="true" />{location}</span>}</div>
            <div className="yt-mega-explore-card-bottom">
                <Link to={path} state={state} className="yt-mega-explore-details">{ar ? "التفاصيل" : "View details"}</Link>
            </div>
        </div>
    </article>;
}
