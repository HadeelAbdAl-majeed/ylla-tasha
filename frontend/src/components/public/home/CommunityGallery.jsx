import { useRef, useState } from "react";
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
    const dialogRef = useRef(null);
    const [selected, setSelected] = useState(null);

    function openImage(moment) {
        setSelected(moment);
        const dialog = dialogRef.current;

        if (dialog && !dialog.open) {
            dialog.showModal();
        }
    }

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
                        <button
                            type="button"
                            className="yt-gallery-image-link"
                            aria-haspopup="dialog"
                            aria-label={`${ar ? "تكبير صورة" : "Enlarge image"}: ${ar ? moment.ar : moment.en}`}
                            onClick={() => openImage(moment)}
                        >
                            <img
                                src={`/images/home/gallery/${moment.image}`}
                                alt={ar ? moment.ar : moment.en}
                                loading="lazy"
                                decoding="async"
                            />
                        </button>

                        <figcaption className="yt-gallery-caption">
                            <span className="yt-gallery-name">
                                {ar ? moment.ar : moment.en}
                            </span>
                        </figcaption>
                    </figure>
                ))}
            </div>

            <dialog
                ref={dialogRef}
                className="yt-gallery-lightbox"
                aria-label={ar ? "معاينة الصورة" : "Image preview"}
                onClose={() => setSelected(null)}
            >
                <div className="yt-gallery-lightbox-header">
                    <strong>
                        {selected
                            ? ar ? selected.ar : selected.en
                            : ""}
                    </strong>

                    <button
                        type="button"
                        className="yt-gallery-close"
                        aria-label={ar ? "إغلاق" : "Close"}
                        onClick={() => dialogRef.current?.close()}
                    >
                        &times;
                    </button>
                </div>

                {selected && (
                    <img
                        src={`/images/home/gallery/${selected.image}`}
                        alt={ar ? selected.ar : selected.en}
                        className="yt-gallery-full-image"
                    />
                )}
            </dialog>
        </section>
    );
}
