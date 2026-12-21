import { X } from "lucide-react";
import { getRootCategory } from "../../../utils/exploreSearchRules.mjs";

export default function ExploreFilters({
    language, options, draft, onChange, onApply, onClear, onClose, mobile = false
}) {
    const ar = language === "ar";
    const categories = options.categories;
    const selectedRoot = getRootCategory(categories, draft.category_id);
    const roots = categories.filter(item => !item.parent_id);
    const descendants = selectedRoot
        ? categories.filter(item => item.parent_id
            && getRootCategory(categories, item.id) === selectedRoot)
        : [];
    const name = item => ar
        ? item.name_ar || item.name_en
        : item.name_en || item.name_ar;

    return (
        <form className="yt-explore-filters" onSubmit={event => {
            event.preventDefault();
            onApply();
        }}>
            <div className="yt-explore-filter-header">
                <h2>{ar ? "الفلاتر" : "Filters"}</h2>
                <div>
                    <button type="button" className="yt-explore-text-button" onClick={onClear}>
                        {ar ? "إلغاء الكل" : "Clear all"}
                    </button>
                    {mobile && (
                        <button type="button" className="yt-explore-close" onClick={onClose}
                            aria-label={ar ? "إغلاق الفلاتر" : "Close filters"}>
                            <X size={22} aria-hidden="true" />
                        </button>
                    )}
                </div>
            </div>
            <fieldset className="yt-explore-fieldset">
                <legend>{ar ? "النشاط" : "Activity"}</legend>
                <label className="yt-explore-radio">
                    <input type="radio" name={mobile ? "mobile-activity" : "desktop-activity"}
                        checked={!draft.category_id}
                        onChange={() => onChange("category_id", "")} />
                    <span>{ar ? "جميع الأنشطة" : "All activities"}</span>
                </label>
                {roots.map(item => (
                    <label key={item.id} className="yt-explore-radio">
                        <input type="radio" name={mobile ? "mobile-activity" : "desktop-activity"}
                            checked={selectedRoot === String(item.id)}
                            onChange={() => onChange("category_id", String(item.id))} />
                        <span>{name(item)}</span>
                    </label>
                ))}
                {selectedRoot && descendants.length > 0 && (
                    <label className="yt-explore-subcategory">
                        <span>{ar ? "نوع النشاط" : "Activity type"}</span>
                        <select value={draft.category_id} onChange={event => onChange("category_id", event.target.value)}>
                            <option value={selectedRoot}>{ar ? "جميع الأنواع" : "All types"}</option>
                            {descendants.map(item => <option key={item.id} value={item.id}>{name(item)}</option>)}
                        </select>
                    </label>
                )}
                {draft.category_id && !selectedRoot && (
                    <p className="yt-explore-filter-note">
                        {ar ? "تم اختيار تصنيف من رابط البحث." : "A category is selected from the search link."}
                    </p>
                )}
            </fieldset>
            <fieldset className="yt-explore-fieldset">
                <legend>{ar ? "سعر الوحدة (د.أ.)" : "Unit price (JOD)"}</legend>
                <div className="yt-explore-price-fields">
                    <label>
                        <span>{ar ? "الأدنى" : "Min"}</span>
                        <input type="number" min="0" max="999999999" step="0.001"
                            value={draft.min_price} placeholder="0"
                            onChange={event => onChange("min_price", event.target.value)} />
                    </label>
                    <label>
                        <span>{ar ? "الأعلى" : "Max"}</span>
                        <input type="number" min="0" max="999999999" step="0.001"
                            value={draft.max_price} placeholder={ar ? "الكل" : "Any"}
                            onChange={event => onChange("max_price", event.target.value)} />
                    </label>
                </div>
            </fieldset>
            <button type="submit" className="yt-button yt-button-primary yt-explore-apply">
                {ar ? "تطبيق الفلاتر" : "Apply filters"}
            </button>
        </form>
    );
}
