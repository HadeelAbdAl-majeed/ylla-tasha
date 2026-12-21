import { MapPin } from "lucide-react";

export default function HeroSection({ language }) {
    const ar = language === "ar";

    return (
        <section
            className="yt-hero"
            aria-labelledby="yt-hero-title"
        >
            <div className="yt-hero-shade" />

            <div className="yt-hero-content">

                <div className="yt-hero-location">
                    <MapPin size={16} aria-hidden="true" />
                    {ar ? "الأردن" : "Jordan"}
                </div>

                <h1 id="yt-hero-title">
                    {ar ? "اكتشف الأردن" : "Discover Jordan"}
                    <br />
                    {ar ? "بطريقة مختلفة" : "Differently."}

                    <svg
                        className="yt-hero-underline"
                        viewBox="0 0 300 24"
                        fill="none"
                        aria-hidden="true"
                    >
                        <path
                            d="M5 18 Q145 -5 295 12 M65 21 Q180 7 270 18"
                            stroke="currentColor"
                            strokeWidth="4"
                            strokeLinecap="round"
                        />
                    </svg>
                </h1>

                <p>
                    {ar
                        ? "تجارب فريدة، أماكن مخفية ومغامرات لا تنسى."
                        : "Unique experiences, hidden gems, and spontaneous adventures."}
                </p>

                <svg
                    className="yt-hero-sparkle"
                    viewBox="0 0 60 60"
                    fill="none"
                    aria-hidden="true"
                >
                    <path
                        d="M30 4 L30 56 M4 30 L56 30 M12 12 L48 48 M48 12 L12 48"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                    />
                </svg>

            </div>
        </section>
    );
}