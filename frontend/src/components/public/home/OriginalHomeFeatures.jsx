import { useState } from "react";
import { Sparkles, Trophy, X } from "lucide-react";

import CommunitySection from "./CommunitySection";
import FeatureCard from "./FeatureCard";

import {
    PlannerIllustration,
    BudgetIllustration
} from "./FeatureIllustrations";

import "../../../styles/public/components/home-features.css";

export default function OriginalHomeFeatures({ language }) {
    const ar = language === "ar";

    const [notice, setNotice] = useState("");

    const messages = {
        community: ar
            ? "سيتم ربط صفحة الرحلات الجماعية في المرحلة القادمة."
            : "The group trips page is not available yet.",

        planner: ar
            ? "سيتم ربط صفحة مخطط الرحلات الذكي في المرحلة القادمة."
            : "The AI trip planner page is not available yet.",

        budget: ar
            ? "ميزة تحدي الميزانية قيد التطوير."
            : "The Budget Challenge is under development."
    };

    return (
        <div className="yt-home-features">

            <CommunitySection
                language={language}
                onExplore={() => setNotice("community")}
            />

            <div className="yt-feature-grid">

                <FeatureCard
                    id="ai-planner"
                    theme="planner"
                    icon={Sparkles}
                    title={ar
                        ? "مخطط الرحلات الذكي"
                        : "AI Planner"}
                    description={ar
                        ? "خطط لمغامرتك القادمة حسب اهتماماتك ووقتك وميزانيتك."
                        : "Your perfect Jordan adventure, planned around your interests, time, and budget."}
                    buttonLabel={ar
                        ? "خطط رحلتك"
                        : "Plan My Trip"}
                    illustration={<PlannerIllustration />}
                    onAction={() => setNotice("planner")}
                />

                <FeatureCard
                    id="budget-challenge"
                    theme="budget"
                    icon={Trophy}
                    title={ar
                        ? "تحدي الميزانية"
                        : "Budget Challenge"}
                    description={ar
                        ? "مغامرات رائعة بميزانية تناسبك. اكتشف إلى أين يمكن أن تأخذك ميزانيتك."
                        : "Big adventures, small budgets. Discover how far your budget can take you."}
                    buttonLabel={ar
                        ? "ابدأ التحدي"
                        : "Take the Challenge"}
                    illustration={<BudgetIllustration />}
                    onAction={() => setNotice("budget")}
                />

            </div>

            {notice && (
                <div
                    className="yt-feature-notice"
                    role="status"
                >
                    <span>{messages[notice]}</span>

                    <button
                        type="button"
                        className="yt-icon-button"
                        aria-label={ar ? "إغلاق" : "Dismiss"}
                        onClick={() => setNotice("")}
                    >
                        <X size={18} />
                    </button>
                </div>
            )}

        </div>
    );
}