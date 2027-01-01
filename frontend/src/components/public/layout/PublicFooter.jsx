import { Link } from "react-router-dom";
import { Globe, MapPin } from "lucide-react";
import "../../../styles/public/components/theme-shell.css";
import "../../../styles/public/pages/support.css";

const groups = [
    ["Support & policies", "الدعم والسياسات", [["Help Center","مركز المساعدة","/help"],["Contact & support","التواصل والدعم","/contact"],["Privacy Policy","سياسة الخصوصية","/privacy"],["Terms & Conditions","الشروط والأحكام","/terms"],["Cancellation & refunds","الإلغاء والاسترداد","/cancellation-policy"]]],
    ["Explore", "استكشف", [["Activities & bookings","الطلعات والحجوزات","/explore"],["Categories","التصنيفات","/explore#explore-categories"],["Destinations","الوجهات","/destinations"]]],
    ["Plan", "خطط لطلعتك", [["Go With Me","يلا معي","/go-with-me"],["Tasha","طشة","/outings"],["Plan an outing","مخطط الطشات","/planner"],["Offers","العروض","/offers"],["Budget challenge","تحدي الميزانية","/planner?mode=budget"]]],
    ["Ylla Tasha", "يلا طشة", [["Why Ylla Tasha","ليش يلا طشة","/#why-ylla-tasha"],["More ways to explore","طرق للاستكشاف","/#more-ways"],["Community moments","لحظات المجتمع","/#community-moments"]]]
];

export default function PublicFooter({ language, onLanguageChange }) {
    const ar = language === "ar";
    return <footer className="yt-new-footer">
        <div className="yt-new-footer-inner">
            <div className="yt-new-footer-grid yt-support-footer-grid">
                <div><Link to="/" className="yt-new-brand" aria-label="Ylla Tasha Home"><img src="/images/brand/logo-horizontal.png" alt="Ylla Tasha" loading="lazy"/></Link><p>{ar?"طشتك الجاية بتبلّش هون.":"Find your next great outing."}</p><p>{ar?"اكتشف الأردن مع يلا طشة.":"Discover Jordan with Ylla Tasha."}</p></div>
                {groups.map(([en,arabic,links])=><nav key={en} aria-label={ar?arabic:en}><h3>{ar?arabic:en}</h3><ul>{links.map(([name,translation,to])=><li key={to}><Link to={to}>{ar?translation:name}</Link></li>)}</ul></nav>)}
            </div>
            <div className="yt-new-footer-bottom"><p>© {new Date().getFullYear()} Ylla Tasha</p><div><button type="button" onClick={onLanguageChange}><Globe size={16}/>{ar?"العربية":"English"}</button><span><MapPin size={16}/>{ar?"الأردن":"Jordan"} · JOD</span></div></div>
        </div>
    </footer>;
}


