import { useEffect, useState } from "react";

import PublicNavbar from "../components/public/layout/PublicNavbar";
import PublicFooter from "../components/public/layout/PublicFooter";
import { Outlet, useLocation } from "react-router-dom";

import "../styles/public/index.css";
import "../styles/public/typography.css";
import "../styles/public/components/navbar.css";
import "../styles/public/components/footer.css";

export default function PublicLayout() {
    const [language, setLanguage] = useState(() => {
        return localStorage.getItem("yt-language") === "ar"
            ? "ar"
            : "en";
    });

    useEffect(() => {
        const root = document.documentElement;
        const previousLang = root.getAttribute("lang");
        const previousDir = root.getAttribute("dir");

        root.lang = language;
        root.dir = language === "ar" ? "rtl" : "ltr";

        return () => {
            if (previousLang === null) root.removeAttribute("lang");
            else root.setAttribute("lang", previousLang);

            if (previousDir === null) root.removeAttribute("dir");
            else root.setAttribute("dir", previousDir);
        };
    }, [language]);

    const { pathname, hash } = useLocation();

    useEffect(() => {
        const frame = requestAnimationFrame(() => {
            const target = hash && document.getElementById(hash.slice(1));
            if (target) target.scrollIntoView({ block: "start" });
            else window.scrollTo(0, 0);
        });
        return () => cancelAnimationFrame(frame);
    }, [pathname, hash]);

    function changeLanguage() {
        const next = language === "en" ? "ar" : "en";

        localStorage.setItem("yt-language", next);
        setLanguage(next);
    }

    return (
        <div
            className={pathname === "/" ? "yt-public yt-home-immersive" : ["/outings", "/go-with-me"].includes(pathname.replace(/\/+$/, "")) ? "yt-public yt-group-immersive" : "yt-public"}
            lang={language}
            dir={language === "ar" ? "rtl" : "ltr"}
        >
            <a href="#yt-main" className="yt-skip-link">
                {language === "ar"
                    ? "انتقل إلى المحتوى"
                    : "Skip to content"}
            </a>

            <PublicNavbar
                language={language}
                onLanguageChange={changeLanguage}
            />

            <main id="yt-main" tabIndex={-1}>
                <Outlet context={{ language }} />
            </main>

            <PublicFooter
                language={language}
                onLanguageChange={changeLanguage}
            />

        </div>
    );
}