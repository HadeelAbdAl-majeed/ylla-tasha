import { Link } from "react-router-dom";
import { ArrowUpRight, Flame } from "lucide-react";

import ExperienceCard from "../cards/ExperienceCard";

export default function TrendingSection({
    language,
    experiences
}) {
    const ar = language === "ar";
    const visible = experiences.slice(0, 4);

    return (
        <section
            id="experiences"
            className="yt-section yt-trending-section"
            aria-labelledby="yt-trending-title"
        >
            <div className="yt-section-heading">

                <div>

                    <h2
                        id="yt-trending-title"
                        className="yt-section-title yt-trending-title"
                    >
                        <Flame
                            size={26}
                            color="#e58a35"
                            aria-hidden="true"
                        />

                        {ar ? "أحدث الطشات" : "Latest Tashat"}

                    </h2>

                    <p className="yt-section-description">
                        {ar
                            ? "اكتشف أحدث التجارب في الأردن"
                            : "Discover the latest experiences in Jordan"}
                    </p>

                </div>

                <Link to="/explore" className="yt-section-action">
                    {ar ? "عرض الكل" : "View All"}
                    <ArrowUpRight size={16} aria-hidden="true" />
                </Link>

            </div>

            {experiences.length === 0 ? (
                <div className="yt-empty-state">
                    {ar
                        ? "لا توجد تجارب متاحة حالياً."
                        : "No experiences available yet."}
                </div>
            ) : (
                <div
                    className="yt-experience-grid"
                    tabIndex={0}
                    role="region"
                    aria-labelledby="yt-trending-title"
                >

                    {visible.map(experience => (
                        <ExperienceCard
                            key={experience.id}
                            experience={experience}
                            language={language}
                        />
                    ))}

                </div>
            )}

        </section>
    );
}