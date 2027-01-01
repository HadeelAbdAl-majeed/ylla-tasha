import { useState } from "react";
import { saveOwnerProfile } from "../services/ownerProfileService";
import { OwnerLanguageContext } from "../hooks/useOwnerLanguage";
import { normalizeOwnerLanguage } from "../utils/ownerIntegrationRules.mjs";

function initialLanguage() {
    try { return normalizeOwnerLanguage(localStorage.getItem("yt-language")); }
    catch { return "en"; }
}

export default function OwnerLanguageProvider({ children }) {
    const [language, updateLanguage] = useState(initialLanguage);
    const [languageBusy, setLanguageBusy] = useState(false);
    const [languageError, setLanguageError] = useState(false);
    async function setLanguage(value) {
        if (languageBusy) return;
        setLanguageBusy(true);
        setLanguageError(false);
        const next = normalizeOwnerLanguage(value);
        updateLanguage(next);
        try { localStorage.setItem("yt-language", next); } catch { /* Storage may be unavailable. */ }
        try { await saveOwnerProfile("preferences", { preferred_language: next }); }
        catch { setLanguageError(true); }
        finally { setLanguageBusy(false); }
    }
    return <OwnerLanguageContext.Provider value={{ language, ar: language === "ar", setLanguage, languageBusy, languageError }}>
        {children}
    </OwnerLanguageContext.Provider>;
}
