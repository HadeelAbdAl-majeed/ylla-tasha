import { useState } from "react";

import OriginalHomeFeatures from "./OriginalHomeFeatures";
import SmartOutingTools from "./SmartOutingTools";

import "../../../styles/public/components/home-features.css";

export default function HomeFeatures({ language }) {
    const ar = language === "ar";

    const [notice, setNotice] = useState("");

    function handleToolSelect(tool) {
        const messages = {
            "budget-challenge": ar
                ? "واجهة تحدي الميزانية قيد التجهيز."
                : "Budget Challenge is coming soon.",
            "ai-planner": ar
                ? "واجهة مخطط الرحلات قيد التجهيز."
                : "AI Trip Planner is coming soon.",
            "plan-with-friends": ar
                ? "التخطيط مع الأصدقاء قيد التجهيز."
                : "Group planning is coming soon.",
            "trip-personality": ar
                ? "اختبار الشخصية السياحية قيد التجهيز."
                : "Trip Personality Quiz is coming soon."
        };

        setNotice(messages[tool] || "");
    }

    return (
        <>
            <OriginalHomeFeatures language={language} />

            <SmartOutingTools
                language={language}
                onSelect={handleToolSelect}
            />

            {notice && (
                <p className="yt-home-feature-notice" role="status">
                    {notice}
                </p>
            )}
        </>
    );
}