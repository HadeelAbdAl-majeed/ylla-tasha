import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from "lucide-react";
import SponsoredPlacements from "../../components/public/SponsoredPlacements";
import { categoryAdPlacement } from "../../utils/sponsoredPlacements.mjs";
import useExperienceFavorites from "../../hooks/useExperienceFavorites";
import OutingCard from "../../components/public/explore/OutingCard";
import { homeLocationLabels, governorateLocations, governorateLocationId } from "../../utils/homeThemeRules.mjs";
import { exploreFilterSummaries, exploreResultRange, removeExploreFilter } from "../../utils/explorePresentation.mjs";
import { getSearchOptions, searchExploreOutings } from "../../services/discoveryService";
import { getJordanDate } from "../../utils/publicSearchRules.mjs";
import { paginationPages, parseExploreResult, validateExploreQuery } from "../../utils/exploreSearchRules.mjs";
import {
    buildPlaceApiParams, exploreCategories, mergedExploreDefaults, mergedExploreUrl,
    readMergedExploreQuery, resetExplorePages, serializeMergedExploreQuery
} from "../../utils/mergedExploreRules.mjs";
import "../../styles/public/components/discovery.css";
import "../../styles/public/pages/explore.css";
import exploreHeroPhoto from "../../assets/explore-jerash-hero.webp";
import "../../styles/public/pages/group-outings.css";
import "../../styles/public/pages/explore-unified.css";
import "../../styles/public/pages/explore-hero.css";

const emptyOptions = { locations: [], categories: [] };
const tr = (ar, en, arabic) => ar ? arabic : en;

function queryMessage(code, ar) {
    const messages = {
        date: ["Choose a valid date, today or later.", "اختر تاريخاً صحيحاً يبدأ من اليوم."],
        price: ["Enter a valid price in JOD, with up to three decimal places.", "أدخل سعراً صحيحاً بالدينار بثلاث منازل عشرية كحد أقصى."],
        range: ["Maximum price must be at least the minimum price.", "يجب أن يكون السعر الأعلى أكبر من أو يساوي السعر الأدنى."]
    };
    return messages[code]?.[ar ? 1 : 0] || "";
}

function useExploreOptions() {
    const [state, setState] = useState({ status: "loading", data: emptyOptions });
    const [retry, setRetry] = useState(0);
    useEffect(() => {
        const controller = new AbortController();
        getSearchOptions(controller.signal).then(data => {
            if (!Array.isArray(data?.locations) || !Array.isArray(data?.categories)) throw new Error("Invalid filter response.");
            if (!controller.signal.aborted) setState({ status: "ready", data });
        }).catch(() => {
            if (!controller.signal.aborted) setState({ status: "error", data: emptyOptions });
        });
        return () => controller.abort();
    }, [retry]);
    return { ...state, retry: () => { setState({ status: "loading", data: emptyOptions }); setRetry(n => n + 1); } };
}

// Each endpoint owns its pagination. Changing one page does not refetch or discard the other.
function useCatalogResults(fetcher, params, enabled) {
    const key = JSON.stringify(params);
    const [retry, setRetry] = useState(0);
    const [snapshot, setSnapshot] = useState(null);
    const requestKey = key + ":" + retry;
    useEffect(() => {
        if (!enabled) return;
        const controller = new AbortController();
        fetcher(JSON.parse(key), controller.signal).then(parseExploreResult).then(data => {
            if (!controller.signal.aborted) setSnapshot({ requestKey, status: "ready", data });
        }).catch(error => {
            if (!controller.signal.aborted) setSnapshot({ requestKey, status: error.response?.status === 422 ? "invalid" : "error", data: null });
        });
        return () => controller.abort();
    }, [enabled, fetcher, key, requestKey]);
    return {
        ...(enabled && snapshot?.requestKey === requestKey ? snapshot : { status: "loading", data: null }),
        retry: () => setRetry(n => n + 1)
    };
}

function CategoryStrip({ categories, selected, language, onChange }) {
    const ar = language === "ar";
    const strip = useRef(null);
    const allTabs = exploreCategories(categories);
    const parentIds = new Set(allTabs.map(item => String(item.parent_id ?? "")));
    const tabs = allTabs.filter(item => !parentIds.has(String(item.id)) || item.slug === "local-experiences" || String(item.id) === selected);
    useEffect(() => {
        const element = strip.current;
        const active = element?.querySelector('[aria-pressed="true"]');
        if (!active) return;
        const bounds = element.getBoundingClientRect();
        const target = active.getBoundingClientRect();
        if (target.left < bounds.left) element.scrollBy({ left: target.left - bounds.left - 8 });
        else if (target.right > bounds.right) element.scrollBy({ left: target.right - bounds.right + 8 });
    }, [selected, categories, language]);
    function move(direction) {
        const element = strip.current;
        if (element) element.scrollBy({ left: direction * (ar ? -1 : 1) * element.clientWidth * 0.75, behavior: "smooth" });
    }
    return <div className="yt-unified-category-bar">
        <button type="button" className="yt-unified-category-arrow" disabled={!tabs.length} onClick={() => move(-1)} aria-label={tr(ar, "Previous categories", "التصنيفات السابقة")}>{ar ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}</button>
        <div ref={strip} id="explore-categories" className="yt-unified-categories" role="group" aria-label={tr(ar, "Categories", "التصنيفات")}>
            <button type="button" aria-pressed={!selected} onClick={() => onChange("")}>{tr(ar, "All", "الكل")}</button>
            {tabs.map(item => <button key={item.id} type="button" aria-pressed={selected === String(item.id)}
                onClick={() => onChange(String(item.id))}>{ar ? item.name_ar || item.name_en : item.name_en || item.name_ar}</button>)}
            {selected && !tabs.some(item => String(item.id) === selected) && <button type="button" aria-pressed="true" onClick={() => onChange("")}>{tr(ar, "Selected category", "التصنيف المحدد")}</button>}
        </div>
        <button type="button" className="yt-unified-category-arrow" disabled={!tabs.length} onClick={() => move(1)} aria-label={tr(ar, "Next categories", "التصنيفات التالية")}>{ar ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}</button>
    </div>;
}

function SearchControls({ query, options, language, onCommit, onClear }) {
    const ar = language === "ar";
    const governorates = governorateLocations(options.data.locations);
    const locationLabels = homeLocationLabels(governorates, language);
    const [draft, setDraft] = useState(query);
    const [error, setError] = useState("");
    const [today, setToday] = useState(() => getJordanDate(new Date()));
    const dialog = useRef(null);
    const trigger = useRef(null);
    const change = (key, value) => { setDraft(previous => ({ ...previous, [key]: value })); setError(""); };
    function submit(event) {
        event.preventDefault();
        const next = resetExplorePages(query, { q: draft.q.trim(), location_id: draft.location_id, category_id: draft.category_id, date: draft.date, min_price: draft.min_price, max_price: draft.max_price, bookable_only: draft.bookable_only });
        const invalid = validateExploreQuery(next, getJordanDate(new Date()));
        if (invalid) { setError(invalid); return; }
        setError("");
        if (dialog.current?.open) dialog.current.close();
        onCommit(next);
    }
    function reset() {
        setDraft(mergedExploreDefaults);
        setError("");
        if (dialog.current?.open) dialog.current.close();
        onClear();
    }
    function cancel() { setDraft(query); setError(""); }
    function fields() {
        return <>
            <label className="yt-unified-field"><span>{tr(ar, "Search", "بحث")}</span><input type="search" value={draft.q} maxLength={100} onChange={event => change("q", event.target.value)} placeholder={tr(ar, "Search activities", "ابحث عن طلعة")} /></label>
            <label className="yt-unified-field"><span>{tr(ar, "Location", "الموقع")}</span><select value={draft.location_id} disabled={options.status !== "ready"} onChange={event => change("location_id", event.target.value)}>
                <option value="">{tr(ar, "Anywhere in Jordan", "أي مكان في الأردن")}</option>
                {governorates.map(item => <option value={item.id} key={item.id}>{locationLabels.get(String(item.id))}</option>)}
            </select></label>
            <label className="yt-unified-field"><span>{tr(ar, "Date", "التاريخ")}</span><input type="date" min={today} max="9998-12-31" value={draft.date} onFocus={() => setToday(getJordanDate(new Date()))} onChange={event => change("date", event.target.value)} /></label>
            <fieldset className="yt-unified-budget-group">
                <legend>{tr(ar, "Unit price (JOD)", "سعر الوحدة (د.أ.)")}</legend>
                <div className="yt-unified-price-fields">
                    <label className="yt-unified-field"><span>{tr(ar, "Min price (JOD)", "أدنى سعر (د.أ.)")}</span><input type="number" min="0" max="999999999" step="0.001" value={draft.min_price} placeholder="0" onChange={event => change("min_price", event.target.value)} /></label>
                    <label className="yt-unified-field"><span>{tr(ar, "Max price (JOD)", "أعلى سعر (د.أ.)")}</span><input type="number" min="0" max="999999999" step="0.001" value={draft.max_price} placeholder={tr(ar, "Any", "الكل")} onChange={event => change("max_price", event.target.value)} /></label>
                </div>
                <p className="yt-unified-filter-note">{tr(ar, "Price matches published booking prices. A date filters to actual available booking slots.", "السعر حسب أسعار الحجز المنشورة. تحديد التاريخ يعرض مواعيد الحجز المتاحة فعلياً.")}</p>
            </fieldset>
            {error && <p className="yt-explore-error" role="alert">{queryMessage(error, ar)}</p>}
            <button className="yt-button yt-button-primary yt-unified-apply" type="submit"><Search size={18} aria-hidden="true" />{tr(ar, "Apply filters", "تطبيق الفلاتر")}</button>
            <button type="button" className="yt-explore-text-button yt-unified-clear" onClick={reset}>{tr(ar, "Clear all", "مسح الكل")}</button>
        </>;
    }
    return <aside className="yt-unified-sidebar" aria-label={tr(ar, "Search and filters", "البحث والفلاتر")}>
        <form className="yt-unified-sidebar-form" onSubmit={submit}>
            <h2>{tr(ar, "Find your tasha", "اكتشف طشتك")}</h2>
            {fields()}
        </form>
        <button ref={trigger} className="yt-unified-filter-button" type="button" onClick={() => { setToday(getJordanDate(new Date())); setError(""); dialog.current?.showModal(); }}><SlidersHorizontal size={19} aria-hidden="true" />{tr(ar, "Filters", "الفلاتر")}</button>
        <dialog ref={dialog} className="yt-unified-filter-dialog" aria-labelledby="yt-unified-filter-title" onCancel={cancel} onClose={() => trigger.current?.focus()}>
            <form onSubmit={submit}>
                <div className="yt-unified-dialog-head"><h2 id="yt-unified-filter-title">{tr(ar, "Find your tasha", "اكتشف طشتك")}</h2><button type="button" onClick={() => { cancel(); dialog.current?.close(); }} aria-label={tr(ar, "Close", "إغلاق")}><X size={22} /></button></div>
                {fields()}
            </form>
        </dialog>
    </aside>;
}

function CatalogSection({ result, language, page, onPage, returnTo, locations, date }) {
    const ar = language === "ar";
    const title = tr(ar, "Activities", "الطلعات");
    const items = result.data?.items || [];
    const bookingsFavorite = useExperienceFavorites(items.map(item=>item.id), "service");
    const total = result.data?.total;
    const last = result.data?.lastPage || 1;
    const range = result.status === "ready" ? exploreResultRange(result.data) : null;
    const number = value => new Intl.NumberFormat(ar ? "ar-JO" : "en-JO").format(value);
    const heading = useRef(null);
    function paginate(next) {
        if (next < 1 || next > last || next === page) return;
        onPage(next);
        heading.current?.focus({ preventScroll: true });
        heading.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    }
    return <section className="yt-unified-section" aria-labelledby="yt-unified-activities">
        <div className="yt-unified-section-head">
            <h2 id="yt-unified-activities" ref={heading} tabIndex={-1}>{title}</h2>
            {total != null && <div className="yt-unified-section-count" aria-live="polite"><span>{number(total)} {tr(ar, "results", "نتيجة")}</span>{range && <small>{ar ? `عرض ${number(range.first)}–${number(range.last)} من ${number(range.total)}` : `Showing ${number(range.first)}–${number(range.last)} of ${number(range.total)}`}</small>}</div>}
        </div>
        {result.status === "loading" ? <div className="yt-explore-grid" role="status" aria-busy="true">
            <span className="yt-sr-only">{tr(ar, "Loading results", "جاري تحميل النتائج")}</span>
            {Array.from({ length: 3 }, (_, i) => <div className="yt-explore-skeleton" key={i} aria-hidden="true" />)}
        </div> : result.status !== "ready" ? <div role="alert" className="yt-explore-empty">
            <p>{result.status === "invalid" ? tr(ar, "Check the selected filters.", "تحقق من الفلاتر.") : tr(ar, "Unable to load results.", "تعذر تحميل النتائج.")}</p>
            <button type="button" className="yt-button yt-button-outline" onClick={result.retry}>{tr(ar, "Try again", "إعادة المحاولة")}</button>
        </div> : !items.length ? <div className="yt-unified-empty">
            <p>{tr(ar, "No bookable activities match your filters.", "لا توجد طلعات قابلة للحجز مطابقة للفلاتر.")}</p>
            {page > 1 && <button className="yt-button yt-button-outline" type="button" onClick={() => paginate(1)}>{tr(ar, "First page", "الصفحة الأولى")}</button>}
        </div> : <div className="yt-explore-grid">
            {items.map(item => <OutingCard key={item.kind+":"+item.id} item={item} language={language} favorite={bookingsFavorite} returnTo={returnTo} locations={locations} date={date}/>)}
        </div>}
        {result.status === "ready" && last > 1 && <nav className="yt-explore-pagination" aria-label={title + " — " + tr(ar, "Pages", "الصفحات")}>
            <button type="button" disabled={page <= 1} onClick={() => paginate(page - 1)} aria-label={tr(ar, "Previous page", "الصفحة السابقة")}>{ar ? <ChevronRight size={19} /> : <ChevronLeft size={19} />}</button>
            {paginationPages(Math.min(page, last), last).map(number => <button key={number} type="button" onClick={() => paginate(number)} aria-current={page === number ? "page" : undefined} aria-label={tr(ar, `Page ${number}`, `صفحة ${number}`)}>{number}</button>)}
            <button type="button" disabled={page >= last} onClick={() => paginate(page + 1)} aria-label={tr(ar, "Next page", "الصفحة التالية")}>{ar ? <ChevronLeft size={19} /> : <ChevronRight size={19} />}</button>
        </nav>}
    </section>;
}

export default function ExplorePage() {
    const { language } = useOutletContext();
    const ar = language === "ar";
    const [params, setParams] = useSearchParams();
    const rawQuery = useMemo(() => readMergedExploreQuery(params), [params]);
    const options = useExploreOptions();
    const query = useMemo(() => {
        if (options.status !== "ready" || !rawQuery.location_id) return rawQuery;
        const location_id = governorateLocationId(options.data.locations, rawQuery.location_id);
        return location_id === rawQuery.location_id ? rawQuery : resetExplorePages(rawQuery, { location_id });
    }, [rawQuery, options.status, options.data.locations]);
    useEffect(() => {
        if (query !== rawQuery) setParams(serializeMergedExploreQuery(query), { replace: true });
    }, [query, rawQuery, setParams]);
    const invalid = validateExploreQuery(query, getJordanDate(new Date()));
    const places = useCatalogResults(searchExploreOutings, buildPlaceApiParams(query), !invalid && (!query.location_id || options.status === "ready"));
    const returnTo = mergedExploreUrl(query);
    const summaries = invalid ? [] : exploreFilterSummaries(query, { ...options.data, locations: governorateLocations(options.data.locations) }, language);
    const searchKey = JSON.stringify([query.q, query.location_id, query.category_id, query.date, query.min_price, query.max_price, query.bookable_only]);
    const selectedCategory = options.data.categories.find(item => String(item.id) === query.category_id);
    function commit(next) {
        const nextParams = serializeMergedExploreQuery(next);
        if (nextParams.toString() !== params.toString()) setParams(nextParams);
    }
    function clear() { commit(mergedExploreDefaults); }
    return <>
        <header className="yt-group-hero yt-explore-hero" aria-labelledby="yt-explore-title">
            <img className="yt-group-hero-photo" src={exploreHeroPhoto} alt="" fetchPriority="high"/>
            <div className="yt-group-hero-content">
                <div className="yt-group-hero-copy">
                    <h1 id="yt-explore-title">{ar ? <>استكشف <span>الأردن.</span></> : <>Explore <span>Jordan.</span></>}</h1>
                    <p>{tr(ar, "Discover and book activities from verified providers across Jordan.", "اكتشف واحجز الطلعات من مقدمي خدمات موثقين في الأردن.")}</p>
                    <div className="yt-trip-actions">
                        <a className="yt-trip-button gold" href="#explore-activities">{tr(ar, "Explore activities", "استكشف الطلعات")}<ArrowRight size={17}/></a>
                        <Link className="yt-trip-button light" to="/planner">{tr(ar, "Plan an outing", "خطط لطشتك")}</Link>
                    </div>
                </div>
            </div>
        </header>
        <div id="explore-activities" className="yt-container yt-explore yt-mega-explore yt-unified-explore yt-explore-catalog" tabIndex={-1}>
        <CategoryStrip categories={options.data.categories} selected={query.category_id} language={language} onChange={category_id => commit(resetExplorePages(query, { category_id }))} />
        {options.status === "loading" && <p className="yt-unified-status" role="status">{tr(ar, "Loading categories and locations…", "جاري تحميل التصنيفات والمواقع…")}</p>}
        {options.status === "error" && <div className="yt-unified-status" role="alert">{tr(ar, "Categories and locations could not be loaded.", "تعذر تحميل التصنيفات والمواقع.")} <button type="button" className="yt-explore-text-button" onClick={options.retry}>{tr(ar, "Try again", "حاول مجدداً")}</button></div>}
        <div className="yt-unified-workspace">
        <SearchControls key={searchKey} query={query} options={options} language={language} onCommit={commit} onClear={clear} />
        <div className="yt-unified-results">
        <div className="yt-unified-toolbar">
            <div className="yt-unified-selection">
                <h2>{selectedCategory ? (ar ? selectedCategory.name_ar || selectedCategory.name_en : selectedCategory.name_en || selectedCategory.name_ar) : tr(ar, "Discover activities", "اكتشف الطلعات")}</h2>
                {!invalid && <div className="yt-mega-explore-applied">
                    {!query.category_id && <span className="yt-mega-explore-chip">{tr(ar, "All categories", "جميع التصنيفات")}</span>}
                    {!query.location_id && <span className="yt-mega-explore-chip">{tr(ar, "Anywhere in Jordan", "أي مكان في الأردن")}</span>}
                    {summaries.map(filter => <button key={filter.key} type="button" className="yt-mega-explore-chip" aria-label={tr(ar, "Remove ", "إزالة ") + filter.label} onClick={() => commit(resetExplorePages(removeExploreFilter(query, filter.key)))}>{filter.label}<X size={15} aria-hidden="true" /></button>)}
                </div>}
            </div>
            <div className="yt-unified-sort-actions">
                {(query.category_id || summaries.length > 0 || query.sort !== "latest" || invalid) && <button type="button" className="yt-explore-text-button" onClick={clear}>{tr(ar, "Clear all", "مسح الكل")}</button>}
                <label className="yt-explore-sort"><span>{tr(ar, "Sort by", "الترتيب")}</span><select value={query.sort} onChange={event => commit(resetExplorePages(query, { sort: event.target.value }))}>
                    <option value="latest">{tr(ar, "Recommended", "مقترحة")}</option>
                    <option value="name">{tr(ar, "Name", "الاسم")}</option>
</select></label>
            </div>
        </div>
        {invalid ? <div className="yt-explore-empty" role="alert"><p>{queryMessage(invalid, ar)}</p><button className="yt-button yt-button-outline" type="button" onClick={clear}>{tr(ar, "Clear filters", "مسح الفلاتر")}</button></div> : <>
            {categoryAdPlacement({ ...query, page: query.place_page }) && places.status === "ready" && <SponsoredPlacements placement="category" categoryId={query.category_id} language={language} limit={2} />}
            <CatalogSection result={places} language={language} page={query.place_page} onPage={place_page => commit({ ...query, place_page })} returnTo={returnTo} locations={options.data.locations} date={query.date} />
        </>}
        </div>
        </div>
        </div>
    </>;
}
