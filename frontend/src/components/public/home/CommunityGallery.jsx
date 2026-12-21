import "../../../styles/public/components/community-gallery.css";

const moments = [
    {
        id: "petra",
        image: "petra.webp",
        en: "Petra",
        ar: "البتراء",
        wide: true
    },
    {
        id: "wadi-rum",
        image: "wadi-rum.webp",
        en: "Wadi Rum",
        ar: "وادي رم"
    },
    {
        id: "amman",
        image: "amman.webp",
        en: "Amman",
        ar: "عمان"
    },
    {
        id: "dead-sea",
        image: "dead-sea.webp",
        en: "Dead Sea",
        ar: "البحر الميت"
    },
    {
        id: "citadel",
        image: "citadel.webp",
        en: "Amman Citadel",
        ar: "جبل القلعة"
    },
    {
        id: "desert",
        image: "desert.webp",
        en: "Desert Adventures",
        ar: "مغامرات الصحراء",
        wide: true
    }
];

export default function CommunityGallery({ language }) {
    const ar = language === "ar";

    return (
        <section
            id="community-moments"
            className="yt-section yt-gallery-section"
            aria-labelledby="yt-gallery-title"
        >
            <div className="yt-gallery-heading">
                <h2
                    id="yt-gallery-title"
                    className="yt-section-title"
                >
                    {ar
                        ? "نصائح السفر ولحظات المجتمع"
                        : "Travel Tips & Community Moments"}
                </h2>
            </div>

            <div className="yt-gallery-grid">
                {moments.map(moment => (
                    <figure
                        key={moment.id}
                        className={`yt-gallery-item ${
                            moment.wide ? "yt-gallery-wide" : ""
                        }`}
                    >
                        <img
                            src={`/images/home/gallery/${moment.image}`}
                            alt={ar ? moment.ar : moment.en}
                            loading="lazy"
                            decoding="async"
                        />
                    </figure>
                ))}
            </div>
        </section>
    );
}