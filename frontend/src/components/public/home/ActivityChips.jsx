import { Compass } from "lucide-react";

export default function ActivityChips({
    language,
    categories = [],
    selected,
    onSelect
}) {
    const ar = language === "ar";

    return (
        <div
            className="yt-activity-chips"
            role="group"
            aria-label={ar ? "\u0627\u0644\u0623\u0646\u0634\u0637\u0629" : "Activities"}
        >
            {categories
                .filter(item => !item.parent_id)
                .slice(0, 6)
                .map(item => {
                    const value = String(item.id);
                    const active = selected === value;

                    return (
                        <button
                            key={item.id}
                            type="button"
                            className="yt-chip"
                            aria-pressed={active}
                            onClick={() => onSelect(active ? "" : value)}
                        >
                            <Compass size={19} aria-hidden="true" />

                            {ar
                                ? item.name_ar || item.name_en
                                : item.name_en || item.name_ar}
                        </button>
                    );
                })}
        </div>
    );
}