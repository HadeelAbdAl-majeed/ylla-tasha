import { Link } from "react-router-dom";
import { destinationExploreUrl } from "../../../utils/exploreSearchRules.mjs";
import { useState } from "react";

import {
    ArrowRight,
    MapPin,
    Mountain,
    Waves
} from "lucide-react";

import {
    jordanDestinations
} from "../../../data/public/jordanDestinations";

import "../../../styles/public/components/jordan-journey.css";

export default function JordanJourneySection({ language, locations = [] }) {
    const ar = language === "ar";
    const locale = ar ? "ar" : "en";

    const [selectedId, setSelectedId] = useState("petra");
    const [failedImages, setFailedImages] = useState([]);

    const destination = jordanDestinations.find(
        item => item.id === selectedId
    ) || jordanDestinations[0];

    const content = destination[locale];

    const hasImage = destination.image
        && !failedImages.includes(destination.id);

    const PlaceholderIcon = destination.id === "aqaba"
        ? Waves
        : Mountain;

    function handleImageError(id) {
        setFailedImages(previous =>
            previous.includes(id)
                ? previous
                : [...previous, id]
        );
    }

    return (
        <section
            id="jordan-journey"
            className="yt-jordan-journey"
            aria-labelledby="yt-jordan-journey-title"
        >

            <div className="yt-journey-heading">

                <span className="yt-journey-eyebrow">
                    {ar
                        ? "رحلة عبر المملكة"
                        : "A JOURNEY THROUGH THE KINGDOM"}
                </span>

                <h2 id="yt-jordan-journey-title">
                    {ar
                        ? "الأردن أقرب مما تتخيل"
                        : "Jordan Is Closer Than You Think"}
                </h2>

            </div>

            <div className="yt-journey-grid">

                <figure
                    className="yt-journey-visual"
                    aria-live="polite"
                >

                    {hasImage ? (
                        <img
                            key={destination.id}
                            src={destination.image}
                            alt={content.name}
                            loading="lazy"
                            decoding="async"
                            onError={() =>
                                handleImageError(destination.id)
                            }
                        />
                    ) : (
                        <div className="yt-journey-placeholder">

                            <PlaceholderIcon
                                size={110}
                                strokeWidth={0.8}
                                aria-hidden="true"
                            />

                            <span>
                                {ar
                                    ? "صورة الوجهة غير متوفرة حالياً"
                                    : "Destination image coming soon"}
                            </span>

                        </div>
                    )}

                    <figcaption className="yt-journey-caption">

                        <span className="yt-journey-location">
                            <MapPin size={16} aria-hidden="true" />

                            {content.location}
                        </span>

                        <h3>{content.name}</h3>

                        <span className="yt-journey-category">
                            {content.category}
                        </span>

                    </figcaption>

                </figure>

                <div className="yt-journey-content">

                    <div
                        className="yt-journey-destinations"
                        role="group"
                        aria-label={
                            ar
                                ? "اختر وجهة سياحية"
                                : "Choose a destination"
                        }
                    >

                        {jordanDestinations.map(item => {

                            const details = item[locale];
                            const active = item.id === destination.id;

                            return (
                                <button
                                    type="button"
                                    key={item.id}
                                    className={
                                        `yt-journey-option${active ? " is-active" : ""}`
                                    }
                                    aria-pressed={active}
                                    onClick={() => setSelectedId(item.id)}
                                >

                                    <span className="yt-journey-number">
                                        {item.number}
                                    </span>

                                    <span className="yt-journey-option-content">

                                        <span className="yt-journey-option-title">
                                            {details.name}
                                        </span>

                                        <span className="yt-journey-option-description">
                                            {details.description}
                                        </span>

                                        <span className="yt-journey-option-category">
                                            {details.category}
                                        </span>

                                    </span>

                                </button>
                            );
                        })}

                    </div>

                    <Link
                        to={destinationExploreUrl(destination, locations)}
                        className="yt-journey-explore"
                    >
                        {ar
                            ? "استكشف التجارب السياحية"
                            : "Explore experiences"}

                        <ArrowRight
                            size={20}
                            aria-hidden="true"
                        />

                    </Link>

                </div>

            </div>

        </section>
    );
}