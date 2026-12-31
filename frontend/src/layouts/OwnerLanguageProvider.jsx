import { useState } from "react";
import { OwnerLanguageContext } from "../hooks/useOwnerLanguage";
import { normalizeOwnerLanguage } from "../utils/ownerIntegrationRules.mjs";

function initialLanguage() {
    try { return normalizeOwnerLanguage(localStorage.getItem("yt-language")); }
    catch { return "en"; }
}

export default function OwnerLanguageProvider({ children }) {
    const [language, updateLanguage] = useState(initialLanguage);
    function setLanguage(value) {
        const next = normalizeOwnerLanguage(value);
        updateLanguage(next);
        try { localStorage.setItem("yt-language", next); } catch { /* Storage may be unavailable. */ }
    }
    return <OwnerLanguageContext.Provider value={{ language, ar: language === "ar", setLanguage }}>
        {children}
    </OwnerLanguageContext.Provider>;
}
