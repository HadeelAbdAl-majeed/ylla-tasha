import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import { CalendarDays, ChevronLeft, ChevronRight, MapPin, Search, SlidersHorizontal } from "lucide-react";

import ExperienceCard from "../../components/public/cards/ExperienceCard";
import ExploreFilters from "../../components/public/explore/ExploreFilters";
import { getSearchOptions, searchExperiences } from "../../services/discoveryService";
import { getJordanDate } from "../../utils/publicSearchRules.mjs";
import {
    buildExploreApiParams, emptyExploreQuery, paginationPages, parseExploreResult,
    readExploreQuery, serializeExploreQuery, validateExploreQuery
} from "../../utils/exploreSearchRules.mjs";

import "../../styles/public/components/discovery.css";
import "../../styles/public/pages/explore.css";

const emptyOptions = { locations: [], categories: [] };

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
        getSearchOptions(controller.signal)
            .then(data => {
                if (!Array.isArray(data?.locations) || !Array.isArray(data?.categories)) {
                    throw new Error("Invalid filter response.");
                }
                if (!controller.signal.aborted) setState({ status: "ready", data });
            })
            .catch(() => {
                if (!controller.signal.aborted) setState({ status: "error", data: emptyOptions });
            });
        return () => controller.abort();
    }, [retry]);

    return {
        ...state,
        retry: () => {
            setState({ status: "loading", data: emptyOptions });
            setRetry(value => value + 1);
        }
    };
}

function ExploreWorkspace({ language, query, onQueryChange, options }) {
    const ar = language === "ar";
    const [today, setToday] = useState(() => getJordanDate(new Date()));
    const [draft, setDraft] = useState(query);
    const [inputError, setInputError] = useState("");
    const [result, setResult] = useState({ status: "loading", data: null });
    const [retry, setRetry] = useState(0);
    const dialogRef = useRef(null);
    const filterButtonRef = useRef(null);
    const invalidQuery = validateExploreQuery(query, today);

    useEffect(() => {
        if (invalidQuery) return undefined;

        const controller = new AbortController();
        searchExperiences(buildExploreApiParams(query), controller.signal)
            .then(parseExploreResult)
            .then(data => {
                if (!controller.signal.aborted) setResult({ status: "ready", data });
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setResult({
                        status: error.response?.status === 422 ? "invalid" : "error",
                        data: null
                    });
                }
            });
        return () => controller.abort();
    }, [query, retry, invalidQuery]);

    function change(name, value) {
        setDraft(previous => ({ ...previous, [name]: value }));
        setInputError("");
    }

    function closeFilters() {
        const dialog = dialogRef.current;
        if (dialog?.open) dialog.close();
    }

    function commit(next) {
        const newToday = getJordanDate(new Date());
        setToday(newToday);
        const error = validateExploreQuery(next, newToday);
        if (error) {
            setInputError(error);
            return false;
        }
        setInputError("");
        closeFilters();
        const changed = onQueryChange(next);
        if (!changed) {
            setDraft(next);
            setResult({ status: "loading", data: null });
            setRetry(value => value + 1);
        }
        return true;
    }

    function apply() {
        commit({ ...draft, q: draft.q.trim(), page: 1 });
    }

    function clear() {
        commit({ ...emptyExploreQuery });
    }

    function changePage(page) {
        if (page < 1 || page > 10000) return;
        commit({ ...query, page });
    }

    function name(item) {
        return ar ? item.name_ar || item.name_en : item.name_en || item.name_ar;
    }

    function showFilters() {
        const dialog = dialogRef.current;
        if (dialog && !dialog.open) dialog.showModal();
    }

    const items = result.data?.items || [];
    const total = result.data?.total;
    const last = result.data?.lastPage || 1;
    const errors = inputError || invalidQuery;

    return (
        <>
            <form className="yt-explore-search" onSubmit={event => {
                event.preventDefault();
                apply();
            }}>
                <label className="yt-explore-search-field">
                    <Search size={23} aria-hidden="true" />
                    <span>
                        <b>{ar ? "البحث عن تجربة" : "Search experiences"}</b>
                        <input type="search" maxLength={100} value={draft.q}
                            placeholder={ar ? "اسم التجربة" : "Experience name"}
                            onChange={event => change("q", event.target.value)} />
                    </span>
                </label>
                <label className="yt-explore-search-field">
                    <MapPin size={23} aria-hidden="true" />
                    <span>
                        <b>{ar ? "الموقع" : "Where to?"}</b>
                        <select value={draft.location_id} disabled={options.status !== "ready"}
                            onChange={event => change("location_id", event.target.value)}>
                            <option value="">{ar ? "أي مكان في الأردن" : "Anywhere in Jordan"}</option>
                            {draft.location_id && !options.data.locations.some(item => String(item.id) === draft.location_id)
                                && <option value={draft.location_id}>{ar ? "الموقع المحدد" : "Selected location"}</option>}
                            {options.data.locations.map(item => <option key={item.id} value={item.id}>{name(item)}</option>)}
                        </select>
                    </span>
                </label>
                <label className="yt-explore-search-field">
                    <CalendarDays size={23} aria-hidden="true" />
                    <span>
                        <b>{ar ? "التاريخ" : "When?"}</b>
                        <input type="date" value={draft.date} min={today} max="9998-12-31"
                            onFocus={() => setToday(getJordanDate(new Date()))}
                            onChange={event => change("date", event.target.value)}
                            aria-label={ar ? "التاريخ (اختياري)" : "When? (optional)"} />
                    </span>
                </label>
                <button className="yt-button yt-button-primary yt-explore-search-submit" type="submit">
                    <Search size={19} aria-hidden="true" /> {ar ? "بحث" : "Search"}
                </button>
            </form>

            {options.status === "loading" && (
                <p className="yt-explore-status" role="status">{ar ? "جاري تحميل الفلاتر…" : "Loading filters…"}</p>
            )}
            {options.status === "error" && (
                <div className="yt-explore-status" role="alert">
                    {ar ? "تعذر تحميل التصنيفات والمواقع." : "Locations and categories could not be loaded."}
                    <button type="button" className="yt-explore-text-button" onClick={options.retry}>
                        {ar ? "إعادة المحاولة" : "Try again"}
                    </button>
                </div>
            )}
            {errors && <p className="yt-explore-error" role="alert">{queryMessage(errors, ar)}</p>}

            <div className="yt-explore-content">
                <aside className="yt-explore-sidebar">
                    <ExploreFilters language={language} options={options.data} draft={draft}
                        onChange={change} onApply={apply} onClear={clear} />
                </aside>
                <section className="yt-explore-results" aria-label={ar ? "نتائج البحث" : "Search results"}>
                    <div className="yt-explore-results-header">
                        <h2 id="yt-explore-results-title" tabIndex={-1} aria-live="polite">
                            {total == null || invalidQuery
                                ? ar ? "التجارب" : "Experiences"
                                : ar
                                    ? `${new Intl.NumberFormat("ar-JO").format(total)} تجربة`
                                    : `${total.toLocaleString("en-JO")} ${total === 1 ? "experience" : "experiences"}`}
                        </h2>
                        <div className="yt-explore-result-actions">
                            <button ref={filterButtonRef} type="button" className="yt-explore-mobile-filter"
                                onClick={showFilters}>
                                <SlidersHorizontal size={18} aria-hidden="true" /> {ar ? "الفلاتر" : "Filters"}
                            </button>
                            <label className="yt-explore-sort">
                                <span>{ar ? "الترتيب" : "Sort by"}</span>
                                <select value={query.sort} onChange={event => commit({ ...query, sort: event.target.value, page: 1 })}>
                                    <option value="latest">{ar ? "الأحدث" : "Latest"}</option>
                                    <option value="name">{ar ? "الاسم" : "Name"}</option>
                                    <option value="price_asc">{ar ? "السعر: الأقل أولاً" : "Price: low to high"}</option>
                                    <option value="price_desc">{ar ? "السعر: الأعلى أولاً" : "Price: high to low"}</option>
                                </select>
                            </label>
                        </div>
                    </div>
                    {invalidQuery ? (
                        <div className="yt-explore-empty">
                            <p>{queryMessage(invalidQuery, ar)}</p>
                            <button className="yt-button yt-button-outline" type="button" onClick={clear}>
                                {ar ? "إلغاء الفلاتر" : "Clear filters"}
                            </button>
                        </div>
                    ) : result.status === "loading" ? (
                        <div role="status" aria-live="polite" className="yt-explore-grid" aria-busy="true">
                            <span className="yt-sr-only">{ar ? "جاري تحميل التجارب" : "Loading experiences"}</span>
                            {Array.from({ length: 6 }, (_, index) => <div className="yt-explore-skeleton" key={index} aria-hidden="true" />)}
                        </div>
                    ) : result.status !== "ready" ? (
                        <div role="alert" className="yt-explore-empty">
                            <p>{result.status === "invalid"
                                ? ar ? "تحقق من التاريخ والفلاتر المختارة." : "Check the selected date and filters."
                                : ar ? "تعذر تحميل التجارب." : "Unable to load experiences."}</p>
                            <button type="button" className="yt-button yt-button-outline"
                                onClick={() => {
                                    setResult({ status: "loading", data: null });
                                    setRetry(value => value + 1);
                                }}>
                                {ar ? "إعادة المحاولة" : "Try again"}
                            </button>
                        </div>
                    ) : items.length === 0 ? (
                        <div className="yt-explore-empty">
                            <Search size={33} aria-hidden="true" />
                            <h3>{ar ? "لا توجد تجارب مطابقة" : "No matching experiences"}</h3>
                            <p>{ar ? "جرّب تاريخاً آخر أو عدّل الفلاتر." : "Try another date or adjust your filters."}</p>
                            <button type="button" className="yt-button yt-button-outline"
                                onClick={query.page > 1 ? () => changePage(1) : clear}>
                                {query.page > 1 ? ar ? "الصفحة الأولى" : "First page" : ar ? "إلغاء الفلاتر" : "Clear filters"}
                            </button>
                        </div>
                    ) : (
                        <div className="yt-explore-grid">
                            {items.map(item => <ExperienceCard key={item.id} experience={item}
                                language={language} variant="explore" date={query.date}
                                returnTo={`/explore${serializeExploreQuery(query).toString() ? `?${serializeExploreQuery(query)}` : ""}`} />)}
                        </div>
                    )}
                    {result.status === "ready" && !invalidQuery && last > 1 && (
                        <nav className="yt-explore-pagination" aria-label={ar ? "صفحات النتائج" : "Results pages"}>
                            <button type="button" disabled={query.page <= 1}
                                onClick={() => changePage(query.page - 1)}
                                aria-label={ar ? "الصفحة السابقة" : "Previous page"}>
                                {ar ? <ChevronRight size={19} /> : <ChevronLeft size={19} />}
                            </button>
                            {paginationPages(query.page, last).map(page => (
                                <button type="button" key={page} aria-current={query.page === page ? "page" : undefined}
                                    aria-label={ar ? `صفحة ${page}` : `Page ${page}`}
                                    onClick={() => page !== query.page && changePage(page)}>
                                    {page}
                                </button>
                            ))}
                            <button type="button" disabled={query.page >= last}
                                onClick={() => changePage(query.page + 1)}
                                aria-label={ar ? "الصفحة التالية" : "Next page"}>
                                {ar ? <ChevronLeft size={19} /> : <ChevronRight size={19} />}
                            </button>
                        </nav>
                    )}
                </section>
            </div>
            <dialog ref={dialogRef} className="yt-explore-filter-dialog"
                aria-label={ar ? "فلاتر التجارب" : "Experience filters"}
                onClose={() => filterButtonRef.current?.focus()}>
                <ExploreFilters language={language} options={options.data} draft={draft}
                    onChange={change} onApply={apply} onClear={clear} onClose={closeFilters} mobile />
                {errors && <p className="yt-explore-error" role="alert">{queryMessage(errors, ar)}</p>}
            </dialog>
        </>
    );
}

export default function ExplorePage() {
    const { language } = useOutletContext();
    const ar = language === "ar";
    const [params, setParams] = useSearchParams();
    const query = useMemo(() => readExploreQuery(params), [params]);
    const queryKey = params.toString();
    const options = useExploreOptions();
    const pendingFocus = useRef(false);

    useEffect(() => {
        if (!pendingFocus.current) return;
        pendingFocus.current = false;
        const title = document.getElementById("yt-explore-results-title");
        title?.focus({ preventScroll: true });
        title?.scrollIntoView({ block: "start" });
    }, [queryKey]);

    function updateQuery(next) {
        const nextParams = serializeExploreQuery(next);
        if (nextParams.toString() === queryKey) return false;
        pendingFocus.current = true;
        setParams(nextParams);
        return true;
    }

    return (
        <div className="yt-container yt-explore">
            <nav className="yt-explore-breadcrumb" aria-label={ar ? "مسار التنقل" : "Breadcrumb"}>
                <Link to="/">{ar ? "الرئيسية" : "Home"}</Link>
                {ar ? <ChevronLeft size={15} aria-hidden="true" /> : <ChevronRight size={15} aria-hidden="true" />}
                <span aria-current="page">{ar ? "استكشف" : "Explore"}</span>
            </nav>
            <header className="yt-explore-intro">
                <h1>{ar ? "استكشف التجارب" : "Explore experiences"}</h1>
                <p>{ar ? "اعثر على طلعتك القادمة في أي مكان بالأردن." : "Find your next Tasha anywhere in Jordan."}</p>
            </header>
            <ExploreWorkspace key={queryKey} language={language} query={query}
                onQueryChange={updateQuery} options={options} />
        </div>
    );
}
