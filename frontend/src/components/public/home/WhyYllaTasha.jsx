import {
    ShieldCheck,
    UsersRound,
    CalendarCheck,
    Leaf
} from "lucide-react";

const benefits = [
    {
        icon: ShieldCheck,
        en: "Verified Experiences",
        ar: "تجارب موثوقة",
        descriptionEn: "Discover experiences from verified businesses and local destinations.",
        descriptionAr: "اكتشف تجارب من منشآت موثقة ووجهات محلية."
    },
    {
        icon: UsersRound,
        en: "Local Hosts",
        ar: "مضيفون محليون",
        descriptionEn: "Connect with locals who know Jordan best.",
        descriptionAr: "تواصل مع أشخاص يعرفون الأردن عن قرب."
    },
    {
        icon: CalendarCheck,
        en: "Easy Booking",
        ar: "حجز بسهولة",
        descriptionEn: "Find and book available experiences in one place.",
        descriptionAr: "اعثر على التجارب المتاحة واحجزها من مكان واحد."
    },
    {
        icon: Leaf,
        en: "Sustainable Travel",
        ar: "سياحة مستدامة",
        descriptionEn: "Explore responsibly and support local communities.",
        descriptionAr: "استكشف بمسؤولية وادعم المجتمعات المحلية."
    }
];

export default function WhyYllaTasha({ language }) {
    const ar = language === "ar";

    return (
        <section
            id="why-ylla-tasha"
            className="yt-why-section"
            aria-labelledby="yt-why-title"
        >
            <div className="yt-why-heading">

                <h2
                    id="yt-why-title"
                    className="yt-section-title"
                >
                    {ar
                        ? "ليش يلا طشة؟"
                        : "Why Ylla Tasha?"}
                </h2>

                <p>
                    {ar
                        ? "تجارب أقرب إلك، ومغامرات تستحق تعيشها."
                        : "More than a trip. A better way to explore Jordan."}
                </p>

            </div>

            <div className="yt-benefits-grid">

                {benefits.map(benefit => {
                    const Icon = benefit.icon;

                    return (
                        <article
                            className="yt-benefit"
                            key={benefit.en}
                        >
                            <div className="yt-benefit-icon">

                                <Icon
                                    size={30}
                                    strokeWidth={1.7}
                                    aria-hidden="true"
                                />

                            </div>

                            <h3>
                                {ar ? benefit.ar : benefit.en}
                            </h3>

                            <p>
                                {ar
                                    ? benefit.descriptionAr
                                    : benefit.descriptionEn}
                            </p>

                        </article>
                    );
                })}

            </div>

        </section>
    );
}