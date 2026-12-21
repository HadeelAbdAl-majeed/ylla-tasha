import { useState } from "react";
import { Link } from "react-router-dom";

import { Globe, MapPin, ArrowRight, Mail } from "lucide-react";

import JordanIllustration from "./JordanIllustration";

function Instagram({ size = 19 }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <rect x="3" y="3" width="18" height="18" rx="5" />
            <circle cx="12" cy="12" r="4" />
            <circle
                cx="17.5"
                cy="6.5"
                r="1"
                fill="currentColor"
                stroke="none"
            />
        </svg>
    );
}

function Facebook({ size = 19 }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
        >
            <path d="M14 21v-8h3l.5-3H14V8c0-.9.3-1.5 1.6-1.5H18V3.8c-.5-.1-1.5-.3-2.7-.3C12.5 3.5 11 5.2 11 8v2H8v3h3v8z" />
        </svg>
    );
}

const footerGroups = [
    {
        en: "Explore",
        ar: "استكشف",
        links: [
            { en: "Experiences", ar: "التجارب", href: "/explore" },
            { en: "Categories", ar: "التصنيفات", href: "/#home-categories" },
            { en: "AI Planner", ar: "مخطط الرحلات", href: "/#ai-planner" },
            { en: "Budget Challenge", ar: "تحدي الميزانية", href: "/#budget-challenge" }
        ]
    },
    {
        en: "Community",
        ar: "المجتمع",
        links: [
            { en: "Go With Me", ar: "يلا معي", href: "/#upcoming-events" },
            { en: "Group Trips", ar: "رحلات جماعية", href: "/#upcoming-events" },
            { en: "Become a Host", ar: "كن مضيفاً" }
        ]
    },
    {
        en: "Support",
        ar: "الدعم",
        links: [
            { en: "Help Center", ar: "مركز المساعدة" },
            { en: "Contact Us", ar: "تواصل معنا" },
            { en: "FAQs", ar: "الأسئلة الشائعة" }
        ]
    },
    {
        en: "About",
        ar: "عن المنصة",
        links: [
            { en: "Our Story", ar: "قصتنا" },
            { en: "Why Ylla Tasha", ar: "ليش يلا طشة", href: "/#why-ylla-tasha" },
            { en: "Privacy Policy", ar: "سياسة الخصوصية" },
            { en: "Terms of Use", ar: "شروط الاستخدام" }
        ]
    }
];

export default function PublicFooter({
    language,
    onLanguageChange
}) {
    const ar = language === "ar";

    const [email, setEmail] = useState("");
    const [notice, setNotice] = useState(false);

    function subscribe(event) {
        event.preventDefault();
        setNotice(true);
    }

    return (
        <>
            <JordanIllustration />

            <footer className="yt-footer">

                <div className="yt-container">

                    <div className="yt-footer-grid">

                        <div className="yt-footer-brand">

                            <a
                                href="#yt-main"
                                className="yt-footer-logo"
                            >
                                Ylla Tasha
                                <span>.</span>
                            </a>

                            <p>
                                {ar
                                    ? "اكتشف الأردن بطريقة مختلفة. تجارب محلية، مغامرات جديدة وذكريات لا تنسى."
                                    : "Discover Jordan differently. Local experiences, new adventures, and unforgettable memories."}
                            </p>

                            <div className="yt-footer-socials">

                                <button
                                    type="button"
                                    aria-label="Instagram"
                                    disabled
                                >
                                    <Instagram size={19} />
                                </button>

                                <button
                                    type="button"
                                    aria-label="Facebook"
                                    disabled
                                >
                                    <Facebook size={19} />
                                </button>

                                <button
                                    type="button"
                                    aria-label={ar ? "البريد الإلكتروني" : "Email"}
                                    disabled
                                >
                                    <Mail size={19} />
                                </button>

                            </div>

                        </div>

                        {footerGroups.map(group => (
                            <div
                                className="yt-footer-group"
                                key={group.en}
                            >
                                <h3>
                                    {ar ? group.ar : group.en}
                                </h3>

                                <ul>
                                    {group.links.map(link => (
                                        <li key={link.en}>

                                            {link.href ? (
                                                <Link to={link.href}>
                                                    {ar ? link.ar : link.en}
                                                </Link>
                                            ) : (
                                                <span aria-disabled="true">
                                                    {ar ? link.ar : link.en}
                                                </span>
                                            )}

                                        </li>
                                    ))}
                                </ul>

                            </div>
                        ))}

                        <div className="yt-footer-newsletter">

                            <h3>
                                {ar
                                    ? "خليك على اطلاع"
                                    : "Stay in the Loop"}
                            </h3>

                            <p>
                                {ar
                                    ? "أفكار رحلات وتجارب جديدة."
                                    : "New adventures and travel inspiration."}
                            </p>

                            <form
                                className="yt-newsletter-form"
                                onSubmit={subscribe}
                            >
                                <label
                                    htmlFor="yt-newsletter-email"
                                    className="yt-sr-only"
                                >
                                    {ar ? "بريدك الإلكتروني" : "Email address"}
                                </label>

                                <input
                                    id="yt-newsletter-email"
                                    type="email"
                                    value={email}
                                    onChange={event => {
                                        setEmail(event.target.value);
                                        setNotice(false);
                                    }}
                                    placeholder={ar
                                        ? "بريدك الإلكتروني"
                                        : "Your email address"}
                                    autoComplete="email"
                                    maxLength={254}
                                    required
                                />

                                <button
                                    type="submit"
                                    aria-label={ar ? "اشتراك" : "Subscribe"}
                                >
                                    <ArrowRight size={20} />
                                </button>

                            </form>

                            {notice && (
                                <p
                                    className="yt-newsletter-notice"
                                    role="status"
                                >
                                    {ar
                                        ? "الاشتراك غير متاح حالياً. لم يتم إرسال بريدك."
                                        : "Subscriptions are not available yet. Your email was not submitted."}
                                </p>
                            )}

                        </div>

                    </div>

                    <div className="yt-footer-bottom">

                        <p>
                            &copy; {new Date().getFullYear()} Ylla Tasha.
                            {" "}
                            {ar
                                ? "جميع الحقوق محفوظة."
                                : "All rights reserved."}
                        </p>

                        <div className="yt-footer-preferences">

                            <button
                                type="button"
                                onClick={onLanguageChange}
                            >
                                <Globe size={16} />
                                {ar ? "العربية" : "English"}
                            </button>

                            <span>
                                <MapPin size={16} />
                                {ar ? "الأردن" : "Jordan"}
                            </span>

                        </div>

                    </div>

                </div>

            </footer>
        </>
    );
}