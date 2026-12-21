import { Users, ArrowUpRight, Mountain } from "lucide-react";

export default function CommunitySection({
    language,
    onExplore
}) {
    const ar = language === "ar";

    return (
        <section
            id="community"
            className="yt-community"
            aria-labelledby="yt-community-title"
        >
            <div className="yt-community-content">

                <span className="yt-feature-eyebrow">
                    <Users size={17} aria-hidden="true" />

                    {ar
                        ? "المغامرة أحلى مع الصحبة"
                        : "Better Together"}
                </span>

                <h2 id="yt-community-title">
                    {ar ? "يلا معي!" : "Go With Me!"}
                </h2>

                <p>
                    {ar
                        ? "تعرف على أشخاص يشاركونك حب المغامرة، واكتشف الأردن مع أصدقاء جدد."
                        : "Meet like-minded explorers, make new friends, and discover Jordan together."}
                </p>

                <button
                    type="button"
                    className="yt-button yt-button-primary"
                    onClick={onExplore}
                >
                    {ar
                        ? "استكشف الرحلات الجماعية"
                        : "Explore Group Trips"}

                    <ArrowUpRight
                        size={18}
                        aria-hidden="true"
                    />
                </button>

            </div>

            <div
                className="yt-community-art"
                aria-hidden="true"
            >
                <Mountain
                    className="yt-community-mountain"
                    strokeWidth={0.8}
                />

                <span className="yt-community-sun" />

                <span className="yt-community-spark">
                    ✦
                </span>
            </div>

        </section>
    );
}