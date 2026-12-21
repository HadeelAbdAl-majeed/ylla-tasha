import { useState } from "react";
import {
    ArrowUpRight,
    Mountain,
    Trees,
    Waves,
    Coffee,
    Landmark,
    Users,
    Compass
} from "lucide-react";

const themes = [
    {
        pattern: /adventure|hiking|مغامر|مشي/i,
        image: "adventure",
        icon: Mountain
    },
    {
        pattern: /nature|camp|forest|طبيع|تخييم/i,
        image: "nature",
        icon: Trees
    },
    {
        pattern: /water|swim|sea|مياه|سباح|بحر/i,
        image: "water",
        icon: Waves
    },
    {
        pattern: /food|caf|restaurant|طعام|مطعم|مقهى|مقاهي/i,
        image: "food",
        icon: Coffee
    },
    {
        pattern: /culture|history|heritage|ثقاف|تاريخ|تراث/i,
        image: "culture",
        icon: Landmark
    },
    {
        pattern: /group|trip|رحلات|جماعي/i,
        image: "group",
        icon: Users
    }
];

function CategoryCard({
    category,
    language,
    selected,
    onSelect
}) {
    const [imageFailed, setImageFailed] = useState(false);

    const name = language === "ar"
        ? category.name_ar || category.name_en
        : category.name_en || category.name_ar;

    const theme = themes.find(item =>
        item.pattern.test(
            `${category.name_en || ""} ${category.name_ar || ""}`
        )
    );

    const Icon = theme?.icon || Compass;

    return (
        <button
            type="button"
            className={`yt-vibe-card ${selected ? "is-selected" : ""}`}
            aria-pressed={selected}
            onClick={() => onSelect(category.id)}
        >
            <div className="yt-vibe-image">

                <Icon size={36} strokeWidth={1.5} />

                {theme && !imageFailed && (
                    <img
                        src={`/images/home/categories/${theme.image}.webp`}
                        alt=""
                        loading="lazy"
                        onError={() => setImageFailed(true)}
                    />
                )}

            </div>

            <span className="yt-vibe-name">
                {name}
            </span>
        </button>
    );
}

export default function CategorySection({
    language,
    categories,
    selected,
    onSelect
}) {
    const ar = language === "ar";
    const [expanded, setExpanded] = useState(false);

    const visible = expanded
        ? categories
        : categories.slice(0, 6);

    return (
        <section
            id="explore"
            className="yt-section yt-vibe-section"
            aria-labelledby="yt-vibe-title"
        >
            <div className="yt-section-heading">

                <h2
                    id="yt-vibe-title"
                    className="yt-section-title"
                >
                    {ar
                        ? "استكشف حسب اهتماماتك"
                        : "Explore Tashat by Vibe"}

                    <span
                        className="yt-heading-spark"
                        aria-hidden="true"
                    >
                        ✦
                    </span>
                </h2>

                {categories.length > 6 && (
                    <button
                        type="button"
                        className="yt-section-action"
                        aria-expanded={expanded}
                        onClick={() => setExpanded(value => !value)}
                    >
                        {expanded
                            ? ar ? "عرض أقل" : "Show Less"
                            : ar ? "عرض الكل" : "View All"}

                        <ArrowUpRight size={16} />
                    </button>
                )}

            </div>

            {categories.length === 0 ? (
                <div className="yt-empty-state">
                    {ar
                        ? "لا توجد تصنيفات متاحة حالياً."
                        : "No categories available yet."}
                </div>
            ) : (
                <div className="yt-vibe-grid">
                    {visible.map(category => (
                        <CategoryCard
                            key={category.id}
                            category={category}
                            language={language}
                            selected={selected === category.id}
                            onSelect={onSelect}
                        />
                    ))}
                </div>
            )}

        </section>
    );
}