import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Clock3, Compass, MapPin, Mountain, Waves } from "lucide-react";
import { jordanDestinations } from "../../../data/public/jordanDestinations";
import { destinationJourneyGuide } from "../../../data/public/destinationJourneyGuide.mjs";
import { destinationExploreUrl } from "../../../utils/exploreSearchRules.mjs";
import "../../../styles/public/components/destination-journey.css";

const copy = {
    en: {
        title: "Find your next Jordanian adventure",
        intro: "Explore five unforgettable destinations and discover what makes each one worth a visit.",
        choose: "Choose a destination", highlights: "Highlights",
        activities: "What to do", duration: "Suggested visit",
        tip: "Before you go", explore: "Explore experiences",
        noImage: "Destination photo unavailable"
    },
    ar: {
        title: "اكتشف وجهتك القادمة في الأردن",
        intro: "تعرّف على خمس وجهات مميزة، واكتشف ما يستحق الزيارة في كل واحدة منها.",
        choose: "اختر وجهة", highlights: "أبرز المعالم",
        activities: "ماذا تفعل؟", duration: "مدة الزيارة المقترحة",
        tip: "قبل الانطلاق", explore: "استكشف التجارب",
        noImage: "صورة الوجهة غير متوفرة"
    }
};

export default function DestinationJourney({ language, locations = [] }) {
    const locale = language === "ar" ? "ar" : "en";
    const labels = copy[locale];
    const destinations = jordanDestinations.filter(item => destinationJourneyGuide[item.id]);
    const selectionRef = useRef(null);
    const [selectedId, setSelectedId] = useState("petra");
    const [failedImages, setFailedImages] = useState([]);
    const selected = destinations.find(item => item.id === selectedId) || destinations[0];
    if (!selected) return null;

    const content = selected[locale];
    const guide = destinationJourneyGuide[selected.id][locale];
    const image = selected.image;
    const hasImage = image && !failedImages.includes(image);
    const Placeholder = selected.id === "aqaba" || selected.id === "dead-sea" ? Waves : Mountain;
    // The shared directory API may supply either an array or a paginated response.
    const locationList = Array.isArray(locations) ? locations : locations?.data?.data || [];
    const target = destinationExploreUrl(selected, locationList);

    function chooseDestination(id) {
        setSelectedId(id);
        if (window.matchMedia("(max-width: 850px)").matches) {
            selectionRef.current?.scrollIntoView({ block: "start" });
        }
    }

    return (
        <section className="yt-destination-journey" aria-labelledby="yt-destination-journey-heading" dir={locale === "ar" ? "rtl" : "ltr"}>
            <header className="yt-dj-heading">
                <h2 id="yt-destination-journey-heading">{labels.title}</h2>
                <p>{labels.intro}</p>
            </header>
            <div className="yt-dj-grid">
                <div ref={selectionRef} className="yt-dj-selection" role="region" aria-label={content.name} aria-live="polite">
                    <figure className="yt-dj-photo">
                        {hasImage ? (
                            <img key={image} src={image} alt={content.name} loading="lazy" decoding="async"
                                onError={() => setFailedImages(previous => [...previous, image])} />
                        ) : (
                            <div className="yt-dj-placeholder">
                                <Placeholder size={76} strokeWidth={1} aria-hidden="true" />
                                <span>{labels.noImage}</span>
                            </div>
                        )}
                        <figcaption>
                            <span><MapPin size={16} aria-hidden="true" />{content.location}</span>
                            <h3>{content.name}</h3>
                            <small>{content.category}</small>
                        </figcaption>
                    </figure>
                    <div className="yt-dj-guide">
                        <div className="yt-dj-facts">
                            <div><Compass size={19} aria-hidden="true" /><div><strong>{labels.activities}</strong><p>{guide.activities}</p></div></div>
                            <div><Clock3 size={19} aria-hidden="true" /><div><strong>{labels.duration}</strong><p>{guide.duration}</p></div></div>
                        </div>
                        <div className="yt-dj-tip"><strong>{labels.tip}</strong><p>{guide.tip}</p></div>
                        <Link className="yt-dj-explore" to={target}>{labels.explore}<ArrowRight size={19} aria-hidden="true" /></Link>
                    </div>
                </div>
                <div className="yt-dj-options" role="group" aria-label={labels.choose}>
                    {destinations.map(item => {
                        const info = item[locale];
                        const details = destinationJourneyGuide[item.id][locale];
                        const active = selected.id === item.id;
                        return (
                            <button type="button" key={item.id} className="yt-dj-option" aria-pressed={active} onClick={() => chooseDestination(item.id)}>
                                <span className="yt-dj-option-copy">
                                    <span className="yt-dj-option-title">{info.name}</span>
                                    <span className="yt-dj-description">{info.description}</span>
                                    <span className="yt-dj-highlights"><strong>{labels.highlights}: </strong>{details.highlights}</span>
                                </span>
                                <ArrowRight className="yt-dj-option-arrow" size={18} aria-hidden="true" />
                            </button>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
