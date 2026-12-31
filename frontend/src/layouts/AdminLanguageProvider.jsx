import { useState } from "react";
import { AdminLanguageContext } from "../hooks/useAdminCatalogLanguage";
import { adminLanguage } from "../utils/adminDashboardRules.mjs";

function initialLanguage() {
    try { return adminLanguage(localStorage.getItem("yt-admin-language") ?? localStorage.getItem("yt-language")); }
    catch { return "en"; }
}

export default function AdminLanguageProvider({ children }) {
    const [language, setLanguage] = useState(initialLanguage);
    function toggleLanguage() {
        const next = language === "ar" ? "en" : "ar";
        setLanguage(next);
        try { localStorage.setItem("yt-admin-language", next); } catch { /* optional storage */ }
    }
    return <AdminLanguageContext.Provider value={{ language, toggleLanguage }}>{children}</AdminLanguageContext.Provider>;
}
