import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, MapPin, Tag } from "lucide-react";
import api from "../../services/api";
import { adCards, placementParams } from "../../utils/sponsoredPlacements.mjs";
import "../../styles/public/components/sponsored-placements.css";

export default function SponsoredPlacements({ placement, categoryId, language, className = "", limit = 2 }) {
    const ar = language === "ar";
    const [snapshot, setSnapshot] = useState(null);
    const [now, setNow] = useState(() => Date.now());
    const key = JSON.stringify(placementParams(placement, categoryId, limit));

    useEffect(() => {
        const params = JSON.parse(key);
        if (!params) return undefined;
        const controller = new AbortController();
        let timer;
        async function load() {
            try {
                const response = await api.get("/api/discovery/advertisements", { params, signal: controller.signal });
                const rows = response.data?.data?.data;
                if (!Array.isArray(rows)) throw new Error("Invalid sponsored placements");
                if (!controller.signal.aborted) {
                    setNow(Date.now());
                    setSnapshot({ key, rows });
                }
            } catch {
                if (!controller.signal.aborted) setSnapshot({ key, rows: [] });
            } finally {
                if (!controller.signal.aborted) timer = setTimeout(load, 60000);
            }
        }
        load();
        const clock = setInterval(() => setNow(Date.now()), 1000);
        return () => { controller.abort(); clearTimeout(timer); clearInterval(clock); };
    }, [key]);

    const cards = adCards(snapshot?.key === key ? snapshot.rows : [], placement, language, now, limit);
    if (!cards.length) return null;
    const offer = placement === "sponsored_offer";
    const label = offer ? (ar ? "عروض مموّلة" : "Sponsored offers") : (ar ? "أنشطة مموّلة" : "Sponsored activities");
    const Icon = offer ? Tag : MapPin;
    return <section className={`yt-sponsored ${className}`} aria-label={label} data-placement={placement} dir={ar ? "rtl" : "ltr"}>
        <div className="yt-sponsored-heading"><h2>{label}</h2><p>{ar ? "إعلانات مدفوعة من شركائنا" : "Paid placements from our partners"}</p></div>
        <div className="yt-sponsored-grid">
            {cards.map(card => <article key={card.id} className="yt-sponsored-card">
                <div className="yt-sponsored-icon"><Icon size={22} aria-hidden="true" /></div>
                <div className="yt-sponsored-content">
                    <span className="yt-sponsored-label">{ar ? "إعلان مموّل" : "Sponsored"}{card.isSandbox && (ar ? " · تجريبي" : " · Sandbox")}</span>
                    <h3 dir="auto">{card.name}</h3>
                    <p dir="auto">{card.provider}</p>
                </div>
                <Link to={card.to} className="yt-sponsored-link" aria-label={`${offer ? ar ? "عرض العرض" : "View offer" : ar ? "عرض المكان" : "View place"}: ${card.name}`}>
                    {offer ? ar ? "تفاصيل العرض" : "View offer" : ar ? "عرض المكان" : "View place"} <ArrowRight size={16} aria-hidden="true" />
                </Link>
            </article>)}
        </div>
    </section>;
}
