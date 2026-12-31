import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Compass, Heart, MapPin, Users } from "lucide-react";
import { getSavedItems, updateFavorite } from "../../../services/favoritesService";
import { favoritePath, favoriteTypes } from "../../../utils/favoriteRules.mjs";
import { formatFils, priceInFils, pricingUnit } from "../../../utils/experienceDetailsRules.mjs";
import { resolveMedia } from "../../../utils/discoveryMedia";
import "../../../styles/public/pages/customer-favorites.css";

const names = { all: ["All","الكل"], service: ["Experiences","التجارب"], business: ["Previously saved providers","مقدمو خدمات محفوظون سابقاً"], trip: ["Group outings","الطلعات الجماعية"] };
const localName = (item, ar) => ar ? item?.name_ar || item?.name_en : item?.name_en || item?.name_ar;
function SavedPhoto({ target, type, ar }) {
    const [failed, setFailed] = useState(false);
    const src = resolveMedia(target?.primary_media);
    const Icon = type === "trip" ? Users : type === "business" ? MapPin : Compass;
    return <span className="yt-saved-photo">{src && !failed ? <img src={src}
        alt={(ar ? target.primary_media.alt_text_ar : target.primary_media.alt_text_en) || ""}
        onError={() => setFailed(true)} loading="lazy" decoding="async" /> : <Icon size={26} aria-hidden="true" />}</span>;
}
function ItemCard({ item, ar, busy, onRemove }) {
    const type = item.favoritable_type, target = item.target;
    const name = target ? localName(target, ar) || target.title || names[type][ar ? 1 : 0]
        : ar ? "عنصر محفوظ غير متاح" : "Saved item unavailable";
    const price = priceInFils(type === "trip" ? target?.estimated_cost : target?.price);
    return <article className="yt-saved-card">
        <div className="yt-saved-top">
            <SavedPhoto key={resolveMedia(target?.primary_media) || "none"} target={target} type={type} ar={ar} />
            <div className="yt-saved-copy"><p className="yt-saved-type">{names[type][ar ? 1 : 0]}</p><h3>{name}</h3>
                <p>{target ? localName(target.location, ar) || localName(target.category, ar) || "" : ar ? "لم يعد متاحاً للاستكشاف" : "No longer available to discover"}</p></div>
            <button type="button" className="yt-favorite-button is-saved" disabled={busy}
                aria-label={ar ? "إزالة من المفضلة: " + name : "Remove from saved items: " + name}
                title={ar ? "إزالة من المفضلة" : "Remove from saved items"} onClick={() => onRemove(item)}>
                <Heart size={19} fill="currentColor" aria-hidden="true" /></button>
        </div>
        <div className="yt-saved-bottom">
            {target && price !== null && type !== "business" ? <span><strong>{formatFils(price, ar ? "ar" : "en")}</strong>
                {type === "service" && <small> / {pricingUnit(target.pricing_unit, ar)}</small>}
                {type === "trip" && <small> {ar ? "تكلفة تقديرية" : "estimated cost"}</small>}</span> : <span />}
            {!target ? <small>{ar ? "التفاصيل غير متاحة" : "Details unavailable"}</small>
                : ["service","trip"].includes(type) ? <Link className="yt-account-button outline compact" to={`/${type === "trip" ? "outings" : "experiences"}/${item.favoritable_id}`}>{ar ? "عرض التفاصيل" : "View details"} <ArrowRight size={15} aria-hidden="true" /></Link>
                : null}
        </div>
    </article>;
}
export default function SavedItems({ ar, type, page }) {
    const [state, setState] = useState({ status: "loading", data: null });
    const [retry, setRetry] = useState(0);
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState(null);
    const lock = useRef(false);
    useEffect(() => {
        const controller = new AbortController();
        getSavedItems(type, page, controller.signal).then(data => {
            if (!controller.signal.aborted) setState({ status: "ready", data });
        }).catch(() => {
            if (!controller.signal.aborted) setState({ status: "error", data: null });
        });
        return () => controller.abort();
    }, [type, page, retry]);
    function refresh() {
        setState({ status: "loading", data: null });
        setRetry(value => value + 1);
    }
    async function change(item, saved) {
        if (lock.current) return;
        lock.current = true;
        setBusy(true);
        try {
            await updateFavorite(item.favoritable_type, item.favoritable_id, saved);
            setNotice({ status: saved ? "restored" : "removed", item: !saved && item.target ? item : null });
        } catch {
            setNotice({ status: "error", item: null });
        } finally {
            lock.current = false;
            setBusy(false);
            refresh();
        }
    }
    const data = state.data;
    const message = notice?.status === "error" ? ar ? "تعذر تأكيد العملية. تحقق من القائمة وحاول مجدداً." : "Unable to confirm the change. Check the list and try again."
        : notice?.status === "restored" ? ar ? "تمت إعادة العنصر إلى المفضلة." : "Item restored to your saved items."
        : ar ? "تمت إزالة العنصر من المفضلة." : "Removed from saved items.";
    return <>
        <header className="yt-account-welcome"><div><h1>{ar ? "محفوظة لوقت لاحق" : "Saved for later"}</h1>
            <p>{ar ? "احتفظ بالطلعات والأنشطة التي تحبها في مكان واحد." : "Keep all your favorite outings and activities together."}</p></div>
            <Link to="/explore" className="yt-account-button">{ar ? "استكشف المزيد" : "Explore more"} <ArrowRight size={17} aria-hidden="true" /></Link></header>
        <div className="yt-saved-toolbar"><nav className="yt-account-filters" aria-label={ar ? "نوع المفضلة" : "Saved item type"}>
            {favoriteTypes.filter(value=>value!=="business" || value===type).map(value => <Link key={value} className={type === value ? "active" : ""} aria-current={type === value ? "page" : undefined} to={favoritePath(value)}>{names[value][ar ? 1 : 0]}</Link>)}</nav>
            {data && <span role="status">{new Intl.NumberFormat(ar ? "ar-JO" : "en-JO").format(data.total)} {ar ? "عنصر محفوظ" : data.total === 1 ? "saved item" : "saved items"}</span>}</div>
        {notice && <div className={`yt-saved-notice${notice.status === "error" ? " error" : ""}`} role="status">
            <span>{message}</span>{notice.item && <button type="button" disabled={busy} onClick={() => change(notice.item, true)}>{ar ? "تراجع" : "Undo removal"}</button>}
        </div>}
        {!data ? <div className="yt-account-empty" role={state.status === "error" ? "alert" : "status"}>
            <p>{state.status === "error" ? ar ? "تعذر تحميل المفضلة." : "Unable to load saved items." : ar ? "جاري تحميل المفضلة…" : "Loading saved items…"}</p>
            {state.status === "error" && <button type="button" className="yt-account-button outline" onClick={refresh}>{ar ? "إعادة المحاولة" : "Retry"}</button>}</div>
            : data.items.length ? <div className="yt-saved-grid">{data.items.map(item => <ItemCard key={item.id} item={item} ar={ar}
                busy={busy} onRemove={value => change(value,false)} />)}</div>
                : <div className="yt-account-empty"><span className="yt-account-icon"><Heart size={23} aria-hidden="true" /></span>
                    <h3>{data.total ? ar ? "لا توجد عناصر في هذه الصفحة" : "No items on this page" : ar ? "لا توجد عناصر محفوظة بعد" : "Nothing saved here yet"}</h3>
                    <p>{data.total ? ar ? "انتقل للصفحة السابقة لعرض المزيد." : "Go to a previous page to see more." : ar ? "اضغط على القلب لحفظ التجارب التي تحبها." : "Tap the heart on things you like to find them here later."}</p>
                    <Link className="yt-account-button" to={data.total ? favoritePath(type, Math.max(1,Math.min(page-1,data.lastPage))) : "/explore"}>{data.total ? ar ? "العودة للنتائج" : "Back to results" : ar ? "استكشف التجارب" : "Explore experiences"}</Link></div>}
        {data && (data.lastPage > 1 || page > 1) && <nav className="yt-account-pagination" aria-label={ar ? "صفحات المفضلة" : "Saved item pages"}>
            {page > 1 && <Link className="yt-account-button outline compact" to={favoritePath(type,Math.max(1,page-1))}>{ar ? "السابق" : "Previous"}</Link>}
            <span>{ar ? "صفحة" : "Page"} {page} / {data.lastPage}</span>
            {page < data.lastPage && <Link className="yt-account-button outline compact" to={favoritePath(type,page+1)}>{ar ? "التالي" : "Next"}</Link>}
        </nav>}
    </>;
}
