// YLLA_GOVERNORATES_ONLY_V1
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, CheckCircle2, Compass, MapPin, Search, ShieldCheck, SlidersHorizontal, Users, Plus, Minus } from "lucide-react";
import useTripData from "../../../hooks/useTripData";
import useExperienceFavorites from "../../../hooks/useExperienceFavorites";
import { governorateLocations, governorateLocationId } from "../../../utils/homeThemeRules.mjs";
import { communitySearch, readCommunityFilters, communityApiFilters, audiences, validDay } from "../../../utils/goWithMeRules.mjs";
import { TripCard, TripLoad, TripPagination } from "./TripUI";

const audienceNames = {anyone:["Anyone","الجميع"],women:["Women only","للنساء فقط"],men:["Men only","للرجال فقط"],families:["Families","للعائلات"]};
const name = (item,ar) => ar ? item?.name_ar || item?.name_en : item?.name_en || item?.name_ar;
const href = (filters) => {
    const params = communitySearch(filters);
    return "/outings" + (params.size ? "?" + params : "");
};
function SafetyStrip({ar}) {
    const items = [
        [MapPin,"Meet in public places","اللقاء في أماكن عامة"],
        [CheckCircle2,"Organizer approves requests","المنظم يوافق على الطلبات"],
        [ShieldCheck,"Report concerns anytime","أبلغ عن أي مشكلة"]
    ];
    return <div className="gwm-safety">{items.map(([Icon,en,a])=><div key={en}><Icon size={19} aria-hidden="true"/><span>{ar?a:en}</span></div>)}</div>;
}
// Filters apply on submit, not on every keystroke.
function Filters({ar,filters,options,onApply}) {
    const [draft,setDraft]=useState(filters);
    const [error,setError]=useState("");
    const t=(en,a)=>ar?a:en;

    const hasAdvanced = Boolean(
        filters.from || filters.to || filters.audience ||
        filters.posted_by || filters.age || filters.budget
    );

    const [advanced,setAdvanced]=useState(hasAdvanced);

    const field=key=>({
        value:draft[key] ?? "",
        onChange:e=>setDraft(old=>({...old,[key]:e.target.value}))
    });

    const locations=governorateLocations(options?.locations||[]);
    const locationId=governorateLocationId(
        options?.locations||[],draft.location_id
    );

    const advancedCount=[
        draft.from,draft.to,draft.audience,
        draft.posted_by,draft.age,draft.budget
    ].filter(Boolean).length;

    function submit(e) {
        e.preventDefault();

        if (
            (draft.from && !validDay(draft.from)) ||
            (draft.to && !validDay(draft.to)) ||
            (draft.from && draft.to && draft.from>draft.to)
        ) {
            setError(t(
                "Choose a valid date range.",
                "اختر نطاق تاريخ صحيحاً."
            ));
            setAdvanced(true);
            return;
        }

        setError("");
        onApply({...draft,location_id:locationId,page:1});
    }

    return (
        <form className="gwm-filters gwm-filters-compact" onSubmit={submit}>
            <div className="gwm-filter-heading">
                <SlidersHorizontal size={20}/>
                <div>
                    <h2>{t("Find your people","دور على رفقة")}</h2>
                    <small>{t("Find your next outing","اكتشف طلعتك القادمة")}</small>
                </div>
            </div>

            <div className="gwm-filter-basics">
                <label>
                    {t("Search","البحث")}
                    <input
                        type="search"
                        maxLength={100}
                        placeholder={t(
                            "Hiking, coffee, food…",
                            "مشي، قهوة، أكل…"
                        )}
                        {...field("q")}
                    />
                </label>

                <label>
                    {t("Governorate","المحافظة")}
                    <select {...field("location_id")} value={locationId}>
                        <option value="">{t("All of Jordan","كل الأردن")}</option>
                        {locations.map(x=>(
                            <option key={x.id} value={x.id}>
                                {name(x,ar)}
                            </option>
                        ))}
                    </select>
                </label>

                <label>
                    {t("Activity","النشاط")}
                    <select {...field("category_id")}>
                        <option value="">{t("All activities","كل الأنشطة")}</option>
                        {(options?.categories||[]).map(x=>(
                            <option key={x.id} value={x.id}>
                                {name(x,ar)}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            <button
                type="button"
                className="gwm-advanced-toggle"
                aria-expanded={advanced}
                aria-controls="gwm-advanced-fields"
                onClick={()=>setAdvanced(v=>!v)}
            >
                <span>
                    {t("Advanced filters","فلاتر إضافية")}
                    {advancedCount>0 && (
                        <span className="gwm-filter-count">
                            {advancedCount}
                        </span>
                    )}
                </span>
                <span aria-hidden="true">{advanced?"−":"+"}</span>
            </button>

            {advanced && (
                <div id="gwm-advanced-fields" className="gwm-advanced-panel">
                    <fieldset>
                        <legend>{t(
                            "Availability · Jordan time",
                            "الموعد · توقيت الأردن"
                        )}</legend>
                        <label>
                            {t("From","من")}
                            <input type="date" max="2037-12-31" {...field("from")}/>
                        </label>
                        <label>
                            {t("To","إلى")}
                            <input type="date" min={draft.from||undefined}
                                max="2037-12-31" {...field("to")}/>
                        </label>
                    </fieldset>

                    <fieldset>
                        <legend>{t("Who can join?","مين ممكن ينضم؟")}</legend>
                        <label>
                            {t("Group preference","نوع المجموعة")}
                            <select {...field("audience")}>
                                <option value="">{t("All groups","كل المجموعات")}</option>
                                {audiences.map(a=>(
                                    <option key={a} value={a}>
                                        {audienceNames[a][ar?1:0]}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label>
                            {t("Posted by","الناشر")}
                            <select {...field("posted_by")}>
                                <option value="">{t("Everyone","الجميع")}</option>
                                <option value="member">{t("Community members","أعضاء المجتمع")}</option>
                                <option value="provider">{t("Approved providers","مقدمو الخدمات المعتمدون")}</option>
                            </select>
                        </label>

                        <label>
                            {t("Your age (optional)","عمرك (اختياري)")}
                            <input type="number" min="18" max="99"
                                step="1" placeholder={t("Any age","أي عمر")}
                                {...field("age")}/>
                        </label>
                    </fieldset>

                    <label>
                        {t("Maximum budget (JOD)","أعلى ميزانية (د.أ)")}
                        <input type="number" min="0" max="999999999"
                            step=".001" placeholder={t("Any budget","أي ميزانية")}
                            {...field("budget")}/>
                    </label>
                </div>
            )}

            {error && (
                <p role="alert" className="yt-trip-notice error">{error}</p>
            )}

            <button className="yt-trip-button" type="submit">
                <Search size={16}/>
                {t("Apply filters","طبق الفلاتر")}
            </button>

            <Link className="gwm-clear" to={href({})}>
                {t("Clear filters","إلغاء الفلاتر")}
            </Link>
        </form>
    );
}
function BuddyResults({ar,filters,onApply}) {
    const results=useTripData("browse",{page:filters.page,filters:communityApiFilters(filters)});
    const favorite=useExperienceFavorites((results.data?.items||[]).map(x=>x.id),"trip");
    return <ResultList ar={ar} filters={filters} results={results} onApply={onApply} render={item=><TripCard key={item.id} trip={item} language={ar?"ar":"en"} favorite={favorite} community/>}/>;
}
function ResultList({ar,filters,results,onApply,render}) {
    const t=(en,a)=>ar?a:en;
    return <>
        <div className="gwm-results-head"><div><h2>{t("Find a trip buddy","لاقي رفقة لطلعتك")}</h2>
            {results.data&&<p role="status">{results.data.total} {t("open outings","طلعة مفتوحة")}</p>}</div>
            <label>{t("Sort by","ترتيب حسب")}<select value={filters.sort} onChange={e=>onApply({...filters,sort:e.target.value,page:1})}><option value="soonest">{t("Soonest first","الأقرب موعداً")}</option><option value="latest">{t("Recently added","الأحدث")}</option><option value="price_asc">{t("Lowest listed price","أقل سعر معلن")}</option></select></label>
        </div>
        {!results.data?<TripLoad state={results} ar={ar}/>:results.data.items.length?<div className="gwm-grid">{results.data.items.map(render)}</div>:<div className="yt-trip-empty gwm-empty"><Users size={32}/><h3>{t("Nothing matches just yet","ما في نتائج مطابقة حالياً")}</h3><p>{t("Try another date, location or budget.","جرب موعداً أو محافظة أو ميزانية مختلفة.")}</p><Link className="yt-trip-button outline" to={href({})}>{t("Clear filters","إزالة الفلاتر")}</Link></div>}
        {results.data&&<TripPagination data={results.data} page={filters.page} ar={ar} to={page=>href({...filters,page})}/>}
    </>;
}
export default function GoWithMeBrowse({language,postForm}) {
    const ar=language==="ar", t=(en,a)=>ar?a:en, [params,setParams]=useSearchParams();
    const rawFilters=readCommunityFilters(params);
    const options=useTripData("options");
    const filters={...rawFilters,location_id:options.data?governorateLocationId(options.data.locations,rawFilters.location_id):rawFilters.location_id};
    const [mobileFilters,setMobileFilters]=useState(false);
    function apply(next) {const p=communitySearch(next);setParams(p);setMobileFilters(false);}
    return <section className="gwm-workspace" id="go-with-me-results">
        <SafetyStrip ar={ar}/>
        <div className="gwm-layout">
            <aside className="gwm-sidebar"><button type="button" className="gwm-mobile-filter yt-trip-button outline" aria-expanded={mobileFilters} aria-controls="gwm-filter-controls" onClick={()=>setMobileFilters(v=>!v)}><SlidersHorizontal size={18}/>{mobileFilters?t("Hide filters","إخفاء الفلاتر"):t("Show filters","عرض الفلاتر")}</button><div id="gwm-filter-controls" className={mobileFilters?"gwm-filter-content is-open":"gwm-filter-content"}><Filters key={params.toString()+"|"+filters.location_id} ar={ar} filters={filters} options={options.data} onApply={apply}/>{options.status==="error"&&<TripLoad state={options} ar={ar}/>}</div></aside>
            <div className="gwm-main"><BuddyResults ar={ar} filters={filters} onApply={apply}/>
                <details id="post-trip" className="gwm-post">
                    <summary className="gwm-post-heading">
                        <span className="gwm-post-copy">
                            <span className="gwm-post-title">{t("Start your own outing","نظم طشتك")}</span>
                            <span className="gwm-post-description">{t("Choose a public meeting point and approve join requests yourself.","حدد نقطة لقاء عامة ووافق على طلبات الانضمام بنفسك.")}</span>
                        </span>
                        <span className="gwm-post-toggle" aria-hidden="true">
                            <Plus className="gwm-post-plus" size={24}/>
                            <Minus className="gwm-post-minus" size={24}/>
                        </span>
                    </summary>
                    <div className="gwm-post-body">{postForm}</div>
                </details>
                <section className="gwm-planner"><Compass size={29}/><div><h3>{t("Need a plan first?","بدك تخطط للطلعة أول؟")}</h3><p>{t("Build an itinerary around your budget in the outing planner.","رتب يومك حسب ميزانيتك في مخطط الطشات.")}</p></div><Link className="yt-trip-button outline" to="/planner">{t("Plan an outing","خطط لطشتك")}<ArrowRight size={16}/></Link></section>
            </div>
        </div>
    </section>;
}
