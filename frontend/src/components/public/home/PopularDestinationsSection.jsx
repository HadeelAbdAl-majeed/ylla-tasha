import { Link } from "react-router-dom";
import { destinationExploreUrl } from "../../../utils/exploreSearchRules.mjs";
import { useState } from "react";

import {
    ArrowRight,
    ArrowLeft,
    Plus,
    Check,
    MapPin,
    Mountain,
    Compass
} from "lucide-react";

import {
    destinationFilters,
    filterDestinations
} from "../../../data/public/popularDestinations";

import "../../../styles/public/components/popular-destinations.css";

export default function PopularDestinationsSection({ language, locations = [] }) {

    const ar = language === "ar";
    const locale = ar ? "ar" : "en";

    const [category, setCategory] = useState("all");
    const [activeIndex, setActiveIndex] = useState(0);
    const [showAll, setShowAll] = useState(false);
    const [saved, setSaved] = useState([]);
    const [failedImages, setFailedImages] = useState([]);

    const destinations = filterDestinations(category);

    const destination = destinations[activeIndex] || destinations[0];

    const content = destination?.[locale];

    const isSaved = destination
        ? saved.includes(destination.id)
        : false;

    const hasImage = destination?.image
        && !failedImages.includes(destination.id);

    function selectCategory(id) {

        setCategory(id);
        setActiveIndex(0);
    }

    function nextDestination() {

        if (destinations.length < 2) {
            return;
        }

        setActiveIndex(previous =>
            (previous + 1) % destinations.length
        );
    }

    function previousDestination() {

        if (destinations.length < 2) {
            return;
        }

        setActiveIndex(previous =>
            (previous - 1 + destinations.length)
            % destinations.length
        );
    }

    function toggleSaved(id) {

        setSaved(previous =>
            previous.includes(id)
                ? previous.filter(item => item !== id)
                : [...previous, id]
        );
    }

    function handleImageError(id) {

        setFailedImages(previous =>
            previous.includes(id)
                ? previous
                : [...previous, id]
        );
    }

    return (
        <section
            id="popular-destinations"
            className="yt-popular-destinations"
            aria-labelledby="yt-popular-title"
        >

            <header className="yt-popular-header">

                <div>

                    <span className="yt-popular-eyebrow">
                        {ar
                            ? "استكشف بطريقتك"
                            : "EXPLORE YOUR WAY"}
                    </span>

                    <h2 id="yt-popular-title">
                        {ar
                            ? "أشهر الوجهات السياحية الأردنية"
                            : "Popular Jordanian Destinations"}
                    </h2>

                </div>

                <button
                    type="button"
                    className="yt-popular-outline"
                    aria-expanded={showAll}
                    aria-controls="yt-popular-all"
                    onClick={() => setShowAll(value => !value)}
                >
                    {showAll
                        ? ar ? "عرض أقل" : "Show less"
                        : ar ? "عرض الكل" : "View all"}

                    <ArrowRight size={17} aria-hidden="true" />
                </button>

            </header>

            <div
                className="yt-popular-filters"
                role="group"
                aria-label={
                    ar
                        ? "تصنيف الوجهات"
                        : "Destination categories"
                }
            >

                {destinationFilters.map(filter => (

                    <button
                        type="button"
                        key={filter.id}
                        className={
                            `yt-popular-filter${
                                category === filter.id
                                    ? " is-active"
                                    : ""
                            }`
                        }
                        aria-pressed={category === filter.id}
                        onClick={() => selectCategory(filter.id)}
                    >
                        {filter[locale]}
                    </button>

                ))}

            </div>

            {destination ? (

                <article className="yt-popular-featured">

                    <div className="yt-popular-image">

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

                            <div className="yt-popular-placeholder">

                                <Mountain
                                    size={90}
                                    strokeWidth={0.8}
                                    aria-hidden="true"
                                />

                                <span>
                                    {ar
                                        ? "صورة الوجهة غير متوفرة"
                                        : "Destination image coming soon"}
                                </span>

                            </div>

                        )}

                        {destinations.length > 1 && (

                            <div className="yt-popular-navigation">

                                <button
                                    type="button"
                                    onClick={previousDestination}
                                    aria-label={
                                        ar
                                            ? "الوجهة السابقة"
                                            : "Previous destination"
                                    }
                                >
                                    {ar
                                        ? <ArrowRight size={20} />
                                        : <ArrowLeft size={20} />}
                                </button>

                                <span>
                                    {activeIndex + 1} / {destinations.length}
                                </span>

                                <button
                                    type="button"
                                    onClick={nextDestination}
                                    aria-label={
                                        ar
                                            ? "الوجهة التالية"
                                            : "Next destination"
                                    }
                                >
                                    {ar
                                        ? <ArrowLeft size={20} />
                                        : <ArrowRight size={20} />}
                                </button>

                            </div>

                        )}

                    </div>

                    <div
                        className="yt-popular-content"
                        aria-live="polite"
                    >

                        <span className="yt-popular-eyebrow">
                            {ar
                                ? "وجهة مميزة"
                                : "FEATURED DESTINATION"}
                        </span>

                        <h3>{content.name}</h3>

                        <span className="yt-popular-location">

                            <MapPin size={16} aria-hidden="true" />

                            {content.location}

                        </span>

                        <p className="yt-popular-description">
                            {content.description}
                        </p>

                        <span className="yt-popular-category">
                            {content.category}
                        </span>

                        <div className="yt-popular-actions">

                            <Link
                                to={destinationExploreUrl(destination, locations)}
                                className="yt-popular-primary"
                            >
                                {ar
                                    ? `استكشف ${content.name}`
                                    : `Explore ${content.name}`}

                                <ArrowRight
                                    size={18}
                                    aria-hidden="true"
                                />
                            </Link>

                            <button
                                type="button"
                                className="yt-popular-outline"
                                aria-pressed={isSaved}
                                onClick={() =>
                                    toggleSaved(destination.id)
                                }
                            >

                                {isSaved
                                    ? <Check size={18} />
                                    : <Plus size={18} />}

                                {isSaved
                                    ? ar ? "تم الاختيار" : "Selected"
                                    : ar ? "أضف لرحلة" : "Add to a trip"}

                            </button>

                        </div>

                        {isSaved && (

                            <p
                                className="yt-popular-notice"
                                role="status"
                            >
                                {ar
                                    ? "تم اختيار الوجهة مؤقتاً. لم يتم حفظ رحلة في حسابك."
                                    : "Destination selected for this session. No trip has been saved to your account."}
                            </p>

                        )}

                    </div>

                </article>

            ) : (

                <div className="yt-popular-empty">

                    <Compass size={44} aria-hidden="true" />

                    <h3>
                        {ar
                            ? "لا توجد وجهات ضمن هذا التصنيف حالياً"
                            : "No destinations in this category yet"}
                    </h3>

                    <button
                        type="button"
                        className="yt-popular-outline"
                        onClick={() => selectCategory("all")}
                    >
                        {ar
                            ? "استكشف جميع الوجهات"
                            : "Explore all destinations"}
                    </button>

                </div>

            )}

            {showAll && (

                <div
                    id="yt-popular-all"
                    className="yt-popular-all"
                >

                    {destinations.map((item, index) => (

                        <button
                            type="button"
                            key={item.id}
                            className={
                                `yt-popular-mini${
                                    destination?.id === item.id
                                        ? " is-active"
                                        : ""
                                }`
                            }
                            aria-pressed={destination?.id === item.id}
                            onClick={() => setActiveIndex(index)}
                        >

                            {item.image
                                && !failedImages.includes(item.id) ? (

                                <img
                                    src={item.image}
                                    alt=""
                                    loading="lazy"
                                    onError={() =>
                                        handleImageError(item.id)
                                    }
                                />

                            ) : (

                                <span className="yt-popular-mini-placeholder">
                                    <Mountain size={35} />
                                </span>

                            )}

                            <span className="yt-popular-mini-title">
                                {item[locale].name}
                            </span>

                        </button>

                    ))}

                </div>

            )}

        </section>
    );
}