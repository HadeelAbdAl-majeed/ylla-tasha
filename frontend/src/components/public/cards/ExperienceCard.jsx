import {
    Heart,
    Star,
    MapPin,
    Clock,
    ArrowRight
} from "lucide-react";

import DiscoveryImage from "./DiscoveryImage";

import { Link } from "react-router-dom";
import { resolveMedia } from "../../../utils/discoveryMedia";
import { activityPath } from "../../../utils/unifiedOutingRules.mjs";
import { experiencePath, pricingUnit } from "../../../utils/experienceDetailsRules.mjs";

export default function ExperienceCard({
    experience,
    language,
    variant = "home",
    date = "",
    returnTo = "/explore"
}) {
    const ar = language === "ar";
    const isExplore = variant === "explore";

    const name = ar
        ? experience.name_ar || experience.name_en
        : experience.name_en || experience.name_ar;

    const businessLocation = experience.location ?? experience.business?.location;

    const location = ar
        ? businessLocation?.name_ar || businessLocation?.name_en
        : businessLocation?.name_en || businessLocation?.name_ar;

    const media = experience.primary_media;

    const rating = Number(
        experience.published_reviews_avg_rating
    );

    const count = Number(
        experience.published_reviews_count || 0
    );

    const hasRating = count > 0
        && Number.isFinite(rating)
        && rating >= 1
        && rating <= 5;

    const hasDatedPrice = experience.available_from_price != null;
    const displayedPrice = hasDatedPrice
        ? experience.available_from_price
        : experience.price;
    const price = Number(displayedPrice);

    const hasPrice = displayedPrice != null
        && Number.isFinite(price)
        && price >= 0;

    const unit = pricingUnit(experience.pricing_unit, ar);
    const target = experience.kind ? activityPath(experience,date) : experiencePath(experience.id,date);
    const linkState = { returnTo };

    const priceContent = hasPrice ? (
        <div className="yt-experience-price">

            {price === 0 ? (
                <strong>{ar ? "مجاني" : "Free"}</strong>
            ) : (
                <>
                    <strong>
                        {hasDatedPrice && (ar ? "ابتداءً من " : "From ")}
                        {new Intl.NumberFormat(
                            ar ? "ar-JO" : "en-JO",
                            {
                                style: "currency",
                                currency: "JOD",
                                maximumFractionDigits: 3
                            }
                        ).format(price)}
                    </strong>

                    {unit && <small> / {unit}</small>}
                </>
            )}

        </div>
    ) : null;

    return (
        <article className={`yt-experience-card${isExplore ? " yt-explore-card" : ""}`}>

            <div className="yt-experience-media">

                <Link to={target} state={linkState} className="yt-experience-image-link" aria-label={name}>
                    <DiscoveryImage
                        src={resolveMedia(media)}
                        alt={ar
                            ? media?.alt_text_ar || name
                            : media?.alt_text_en || name}
                    />
                </Link>

                <button
                    type="button"
                    className="yt-experience-favorite"
                    aria-label={ar ? "المفضلة" : "Favorites"}
                    title={ar
                        ? "المفضلة غير متاحة حالياً"
                        : "Favorites coming soon"}
                    disabled
                >
                    <Heart size={19} />
                </button>

                {hasRating && (
                    <span className="yt-experience-rating">

                        <Star size={13} fill="currentColor" />

                        {rating.toFixed(1)}

                        <small>({count})</small>

                    </span>
                )}

            </div>

            <div className="yt-experience-body">

                <h3><Link to={target} state={linkState}>{name}</Link></h3>

                {location && (
                    <div className="yt-experience-meta yt-experience-location">
                        <MapPin size={14} />
                        {location}
                    </div>
                )}

                {Number(experience.duration_minutes) > 0 && (
                    <div className="yt-experience-meta">
                        <Clock size={14} />

                        {experience.duration_minutes}

                        {ar ? " دقيقة" : " min"}
                    </div>
                )}

                {isExplore ? (
                    <div className="yt-explore-card-footer">
                        {priceContent}
                        <Link to={target} state={linkState} className="yt-explore-details">
                            {ar?"تحقق من الحجز":"Check availability"}
                            <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                    </div>
                ) : priceContent}

            </div>

        </article>
    );
}