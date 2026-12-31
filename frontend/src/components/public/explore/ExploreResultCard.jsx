import FavoriteButton from "../favorites/FavoriteButton";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Clock, MapPin, Star } from "lucide-react";
import { resolveMedia } from "../../../utils/discoveryMedia";
import { experiencePath, formatFils, pricingUnit } from "../../../utils/experienceDetailsRules.mjs";
import { exploreCardFacts } from "../../../utils/explorePresentation.mjs";

function Thumbnail({ src, alt, category }) {
    const [failed, setFailed] = useState(false);
    if (!src || failed) {
        return <div className="yt-mega-explore-thumb yt-mega-explore-category" aria-label={category}>
            <span>{category}</span>
        </div>;
    }
    return <div className="yt-mega-explore-thumb">
        <img src={src} alt={alt} loading="lazy" decoding="async"
            onError={() => setFailed(true)} />
    </div>;
}

export default function ExploreResultCard({ experience, language, date, returnTo, favorite, showProvider = false }) {
    const ar = language === "ar";
    const nameFor = item => ar ? item?.name_ar || item?.name_en : item?.name_en || item?.name_ar;
    const name = nameFor(experience) || (ar ? "تجربة" : "Experience");
    const location = nameFor(experience.business?.location);
    const provider = nameFor(experience.business);
    const category = nameFor(experience.category) || (ar ? "تجربة" : "Experience");
    const src = resolveMedia(experience.primary_media);
    const alt = (ar ? experience.primary_media?.alt_text_ar : experience.primary_media?.alt_text_en) || name;
    const { price, from, rating } = exploreCardFacts(experience);
    const duration = Number(experience.duration_minutes);
    const path = experiencePath(experience.id, date);
    const state = { returnTo };
    const unit = pricingUnit(experience.pricing_unit, ar);

    return (
        <article className="yt-mega-explore-card">
            <div className="yt-mega-explore-card-media">
                <Link to={path} state={state} aria-label={ar ? `عرض ${name}` : `View ${name}`}>
                    <Thumbnail key={src || "none"} src={src} alt={alt} category={category} />
                </Link>
                {rating && <span className="yt-mega-explore-rating">
                    <Star size={13} fill="currentColor" aria-hidden="true" />
                    {rating.score.toFixed(1)}
                </span>}
                <div className="yt-mega-explore-favorite">
                    <FavoriteButton favorite={favorite} id={experience.id} name={name} language={language} />
                </div>
            </div>
            <div className="yt-mega-explore-card-body">
                <p className="yt-mega-explore-category-label">{category}</p>
                <h3><Link to={path} state={state}>{name}</Link></h3>
                {showProvider && provider && <p className="yt-unified-provider">{provider}</p>}
                <div className="yt-mega-explore-card-meta">
                    {location && <span><MapPin size={14} aria-hidden="true" />{location}</span>}
                    {Number.isFinite(duration) && duration > 0 &&
                        <span><Clock size={14} aria-hidden="true" />{duration} {ar ? "دقيقة" : "min"}</span>}
                </div>
                <div className="yt-mega-explore-card-bottom">
                    {price === null
                        ? <span className="yt-mega-explore-price-note">{ar ? "راجع تفاصيل السعر" : "See pricing details"}</span>
                        : <div className="yt-mega-explore-price">
                            <strong>{price === 0 ? (ar ? "مجاني" : "Free") :
                                <>{from && (ar ? "ابتداءً من " : "From ")}{formatFils(price, language)}</>}</strong>
                            <small> / {unit}</small>
                        </div>}
                    <Link to={path} state={state} className="yt-mega-explore-details">
                        {ar ? "التفاصيل" : "View details"}
                    </Link>
                </div>
            </div>
        </article>
    );
}