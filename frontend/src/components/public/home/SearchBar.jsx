// YLLA_GOVERNORATES_ONLY_V1
import { useState } from "react";
import {governorateLocations,governorateLocationId} from "../../../utils/homeThemeRules.mjs";
import { getJordanDate } from "../../../utils/publicSearchRules.mjs";

import {
    MapPin,
    CalendarDays,
    Compass,
    Wallet,
    Search
} from "lucide-react";

export default function SearchBar({
    language,
    filters,
    options,
    loading,
    error,
    onRetry,
    onChange,
    onSearch
}) {
    const ar = language === "ar";
    const [minDate, setMinDate] = useState(() => getJordanDate(new Date()));

    function update(event) {
        onChange(event.target.name, event.target.value);
    }

    function name(item) {
        return ar
            ? item.name_ar || item.name_en
            : item.name_en || item.name_ar;
    }

    return (
        <>
            <form
                className="yt-home-search"
                onSubmit={event => {
                    event.preventDefault();
                    onSearch();
                }}
                aria-label={ar ? "\u0627\u0644\u0628\u062D\u062B" : "Search"}
            >
                <label className="yt-search-field">
                    <MapPin size={23} aria-hidden="true" />

                    <span className="yt-search-field-content">
                        <span className="yt-search-label">
                            {ar ? "\u0627\u0644\u0645\u0648\u0642\u0639" : "Where to?"}
                        </span>

                        <select
                            name="location"
                            value={governorateLocationId(options.locations,filters.location)}
                            onChange={update}
                            disabled={loading || error}
                        >
                            <option value="">
                                {ar ? "\u0623\u064A \u0645\u0643\u0627\u0646" : "Anywhere in Jordan"}
                            </option>

                            {governorateLocations(options.locations).map(item => (
                                <option key={item.id} value={item.id}>
                                    {name(item)}
                                </option>
                            ))}
                        </select>
                    </span>
                </label>

                <label className="yt-search-field">
                    <CalendarDays size={23} aria-hidden="true" />

                    <span className="yt-search-field-content">
                        <span className="yt-search-label">
                            {ar ? "\u0627\u0644\u062A\u0627\u0631\u064A\u062E" : "When?"}
                        </span>

                        <input
                            type="date"
                            name="date"
                            value={filters.date}
                            min={minDate}
                            max="9998-12-31"
                            onFocus={() => setMinDate(getJordanDate(new Date()))}
                            onChange={update}
                            disabled={loading || error}
                            aria-label={ar ? "التاريخ (اختياري)" : "When? (optional)"}
                        />
                    </span>
                </label>

                <label className="yt-search-field">
                    <Compass size={23} aria-hidden="true" />

                    <span className="yt-search-field-content">
                        <span className="yt-search-label">
                            {ar ? "\u0627\u0644\u0646\u0634\u0627\u0637" : "Activity"}
                        </span>

                        <select
                            name="activity"
                            value={filters.activity}
                            onChange={update}
                            disabled={loading || error}
                        >
                            <option value="">
                                {ar ? "\u0627\u0644\u0643\u0644" : "Any activity"}
                            </option>

                            {options.categories.map(item => (
                                <option key={item.id} value={item.id}>
                                    {name(item)}
                                </option>
                            ))}
                        </select>
                    </span>
                </label>

                <label className="yt-search-field">
                    <Wallet size={23} aria-hidden="true" />

                    <span className="yt-search-field-content">
                        <span className="yt-search-label">
                            {ar ? "أعلى سعر للوحدة" : "Max unit price"}
                        </span>

                        <select
                            name="budget"
                            value={filters.budget}
                            onChange={update}
                        >
                            <option value="">
                                {ar ? "\u0623\u064A \u0645\u064A\u0632\u0627\u0646\u064A\u0629" : "Any budget"}
                            </option>

                            {[10, 20, 50, 100].map(value => (
                                <option key={value} value={value}>
                                    {value} JOD
                                </option>
                            ))}
                        </select>
                    </span>
                </label>

                <button
                    type="submit"
                    className="yt-button yt-button-primary yt-search-submit"
                    disabled={loading || error}
                >
                    <Search size={20} aria-hidden="true" />
                    {ar ? "\u0628\u062D\u062B" : "Search"}
                </button>
            </form>

            {loading && (
                <p className="yt-search-notice" role="status">
                    {ar ? "\u062C\u0627\u0631\u064A \u0627\u0644\u062A\u062D\u0645\u064A\u0644" : "Loading filters..."}
                </p>
            )}

            {error && (
                <div className="yt-search-notice" role="alert">
                    {ar ? "\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0645\u064A\u0644" : "Unable to load filters."}

                    <button
                        type="button"
                        className="yt-section-action"
                        onClick={onRetry}
                    >
                        {ar ? "\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629" : "Try again"}
                    </button>
                </div>
            )}
        </>
    );
}