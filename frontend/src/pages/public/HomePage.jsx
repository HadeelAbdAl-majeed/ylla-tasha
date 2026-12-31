import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useOutletContext } from "react-router-dom";
import { ArrowRight, CalendarDays, ChefHat, CupSoda, Compass, Clapperboard, Castle, MapPin, Trees, ShieldCheck, Users, UsersRound, Wallet, Tag } from "lucide-react";
import { getHomeData, getSearchOptions } from "../../services/discoveryService";
import { homeExploreUrl } from "../../utils/exploreSearchRules.mjs";
import { getJordanDate } from "../../utils/publicSearchRules.mjs";
import { categoryTarget, homeDestinationTarget, homeLocationLabels, homeShortcuts, governorateLocations } from "../../utils/homeThemeRules.mjs";
import SponsoredPlacements from "../../components/public/SponsoredPlacements";
import ExperienceCard from "../../components/public/cards/ExperienceCard";
import EventsCommunitySection from "../../components/public/home/EventsCommunitySection";
import CommunityGallery from "../../components/public/home/CommunityGallery";
import JordanJourneySection from "../../components/public/home/JordanJourneySection";
import PopularDestinationsSection from "../../components/public/home/PopularDestinationsSection";
import WildJordanSection from "../../components/public/home/WildJordanSection";
import HomeFeatures from "../../components/public/home/HomeFeatures";
import "../../styles/public/components/discovery.css";
import "../../styles/public/pages/home.css";
import "../../styles/public/pages/home-polish.css";
import "../../styles/public/pages/home-theme.css";

const icons = { restaurants: ChefHat, cafes: CupSoda, entertainment: Clapperboard, outdoor: Trees, culture: Castle };
const categoryHints = {
    restaurants: { en: "Food & dining", ar: "الأكل والمطاعم" },
    cafes: { en: "Meet & relax", ar: "قعدة وراحة" },
    entertainment: { en: "Fun & games", ar: "مرح وألعاب" },
    outdoor: { en: "Nature & adventure", ar: "طبيعة ومغامرات" },
    culture: { en: "Heritage & arts", ar: "تراث وفنون" }
};
const initialFilters = { location: "", date: "", activity: "", budget: "" };
const destinations = [
    { id:"amman", image:"amman", en:{name:"Amman",sub:"Food, cafés & city life"}, ar:{name:"عمان",sub:"مطاعم ومقاهٍ وحياة المدينة"} },
    { id:"wadi-rum", image:"rum", en:{name:"Wadi Rum",sub:"Desert adventures"}, ar:{name:"وادي رم",sub:"مغامرات صحراوية"} },
    { id:"petra", image:"petra", en:{name:"Petra",sub:"A wonder carved in stone"}, ar:{name:"البتراء",sub:"مدينة الورد المنحوتة بالصخر"} },
    { id:"dana", image:"dana-canyon", en:{name:"Ajloun",sub:"Nature & mountain trails"}, ar:{name:"عجلون",sub:"الطبيعة ومسارات الجبال"} },
    { id:"jerash", image:"jerash", en:{name:"Jerash",sub:"History & culture"}, ar:{name:"جرش",sub:"التاريخ والثقافة"} },
    { id:"dead-sea", image:"deadsea", en:{name:"Dead Sea",sub:"Relax & unwind"}, ar:{name:"البحر الميت",sub:"الراحة والاستجمام"} }
];
const asset = name => `/images/home/theme/${name}.webp`;

function DestinationCards({ destinations, language, locations }) {
    const [activeIndex, setActiveIndex] = useState(2);
    useEffect(() => {
        const timer = window.setInterval(() => {
            setActiveIndex(current => (current + 1) % destinations.length);
        }, 2600);
        return () => window.clearInterval(timer);
    }, [destinations.length]);

    return <div className="yt-new-destination-grid yt-destination-opening">
        {destinations.map((d, index) => <Link
            className={`yt-new-destination yt-new-destination-${d.id}${activeIndex === index ? " is-active" : ""}`}
            key={d.id}
            to={homeDestinationTarget(d, locations)}
            aria-label={`${d[language].name} — ${d[language].sub}`}
            onMouseEnter={() => setActiveIndex(index)}
            onFocus={() => setActiveIndex(index)}
        >
            <img src={`/images/home/theme/${d.image}.webp`} alt={d[language].name} loading="lazy" decoding="async"/>
            <span className="yt-new-destination-text">
                <strong>{d[language].name}</strong>
                <span>{d[language].sub}</span>
                <ArrowRight size={20}/>
            </span>
        </Link>)}
    </div>;
}
function SectionHeading({ title, subtitle, action, to }) {
    return <div className="yt-new-heading">
        <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
        {to && <Link className="yt-new-link" to={to}>{action}<ArrowRight size={17} aria-hidden="true" /></Link>}
    </div>;
}
function Field({ icon: Icon, label, children }) {
    return <label className="yt-new-field"><span>{label}</span><span className="yt-new-input"><Icon size={20} aria-hidden="true" />{children}</span></label>;
}
function HomeSearch({ ar, filters, change, options, status, retry, submit }) {
    const [today, setToday] = useState(() => getJordanDate(new Date()));
    const governorates = governorateLocations(options.locations);
    const locationLabels = homeLocationLabels(governorates, ar ? "ar" : "en");
    const name = c => ar ? c.name_ar || c.name_en : c.name_en || c.name_ar;
    return <form className="yt-new-search" onSubmit={event => { event.preventDefault(); submit(); }} aria-label={ar ? "البحث عن الطشات" : "Search outings"}>
        <h2 className="yt-new-search-title">{ar ? "شو مخطط اليوم؟" : "What are you planning?"}</h2>
        <div className="yt-new-fields">
            <Field icon={MapPin} label={ar?"الموقع":"Where?"}><select name="location" value={filters.location} onChange={e=>change("location",e.target.value)} disabled={status!=="ready"}><option value="">{ar?"أي مكان":"Any location"}</option>{governorates.map(c=><option value={c.id} key={c.id}>{locationLabels.get(String(c.id))}</option>)}</select></Field>
            <Field icon={Compass} label={ar?"نوع النشاط":"Activity"}><select name="activity" value={filters.activity} onChange={e=>change("activity",e.target.value)} disabled={status!=="ready"}><option value="">{ar?"كل الأنشطة":"Any activity"}</option>{options.categories.map(c=><option value={c.id} key={c.id}>{name(c)}</option>)}</select></Field>
            <Field icon={CalendarDays} label={ar?"التاريخ":"When?"}><input name="date" type="date" value={filters.date} min={today} max="9998-12-31" onFocus={()=>setToday(getJordanDate(new Date()))} onChange={e=>change("date",e.target.value)} /></Field>
            <Field icon={Wallet} label={ar?"أعلى سعر للوحدة":"Max unit price"}><select name="budget" value={filters.budget} onChange={e=>change("budget",e.target.value)}><option value="">{ar?"أي ميزانية":"Any budget"}</option>{[10,20,50,100].map(n=><option key={n} value={n}>{n} JOD</option>)}</select></Field>
            <button type="submit" className="yt-new-primary" disabled={status==="loading"}>{ar?"ابحث عن طشتك":"Find my tasha"}</button>
        </div>
        {status==="loading" && <p role="status">{ar?"جاري تحميل الفلاتر...":"Loading filters..."}</p>}
        {status==="error" && <p role="alert">{ar?"تعذر تحميل الفلاتر. البحث العام متاح.":"Filters unavailable. You can still explore."} <button type="button" onClick={retry} className="yt-new-text-button">{ar?"إعادة المحاولة":"Try again"}</button></p>}
    </form>;
}

export default function HomePage() {
    const { language } = useOutletContext();
    const ar = language==="ar";
    const navigate = useNavigate();
    const { hash, key } = useLocation();
    const tripsRef = useRef(null);
    const moreRef = useRef(null);
    const offersRef = useRef(null);
    const [filters,setFilters] = useState(initialFilters);
    const [options,setOptions] = useState({locations:[],categories:[]});
    const [optionsStatus,setOptionsStatus] = useState("loading");
    const [home,setHome] = useState(null);
    const [homeStatus,setHomeStatus] = useState("loading");
    const [optionsRetry,setOptionsRetry] = useState(0);
    const [homeRetry,setHomeRetry] = useState(0);
    useEffect(()=>{
        const controller=new AbortController();
        getSearchOptions(controller.signal).then(value=>{
            if(!controller.signal.aborted){setOptions(value);setOptionsStatus("ready");}
        }).catch(()=>{if(!controller.signal.aborted)setOptionsStatus("error");});
        return ()=>controller.abort();
    },[optionsRetry]);
    useEffect(()=>{
        const controller=new AbortController();
        getHomeData(controller.signal).then(value=>{
            if(!Array.isArray(value?.services)||!Array.isArray(value?.offers))throw new Error("Invalid home response");
            if(!controller.signal.aborted){setHome(value);setHomeStatus("ready");}
        }).catch(()=>{if(!controller.signal.aborted)setHomeStatus("error");});
        return ()=>controller.abort();
    },[homeRetry]);
    useEffect(()=>{
        if ((hash==="#upcoming-events" || hash==="#group-trips") && tripsRef.current) tripsRef.current.open=true;
        if (["#community-moments","#jordan-journey","#wild-jordan","#ai-planner","#budget-challenge","#popular-destinations","#smart-outing-tools"].includes(hash) && moreRef.current) moreRef.current.open=true;
        if (hash==="#local-offers" && offersRef.current) offersRef.current.open=true;
    },[hash,key]);
    const choices=homeShortcuts(options.categories);
    const Arrow=ArrowRight;
    const offers=home?.offers || [];
    const experiences=home?.services || [];
    function change(name,value){setFilters(previous=>({...previous,[name]:value}));}
    function retryOptions(){setOptionsStatus("loading");setOptionsRetry(n=>n+1);}
    function retryHome(){setHomeStatus("loading");setHomeRetry(n=>n+1);}



    return <div className="yt-home-theme">
        <section className="yt-new-hero" aria-labelledby="yt-new-title">
            <div className="yt-new-wrap yt-immersive-content">
                <div className="yt-immersive-copy">
                    <h1 id="yt-new-title">{ar?<>طشتك الجاية<br/><span>بتبلّش هون.</span></>:<>Your next <span>tasha</span><br/>starts here.</>}</h1>
                    <p>{ar?"اكتشف قعدة كافيه، طلعة عائلية أو مغامرة جديدة مع أصحابك. كل شي بمكان واحد.":"Find a café for tonight, a family day out, or a new adventure with friends. All in one place."}</p>
                    <div className="yt-immersive-actions">
                        <Link className="yt-immersive-explore" to="/explore">{ar?"استكشف الطشات":"Explore outings"}<ArrowRight size={19} aria-hidden="true"/></Link>
                        <Link className="yt-immersive-plan" to="/planner"><CalendarDays size={18} aria-hidden="true"/>{ar?"خطط لطشتك":"Plan an outing"}</Link>
                    </div>
                </div>
            </div>
        </section>
        <div className="yt-new-wrap yt-new-search-wrap"><HomeSearch ar={ar} filters={filters} change={change} options={options} status={optionsStatus} retry={retryOptions} submit={()=>navigate(homeExploreUrl(filters))}/></div>
        <section id="home-categories" className="yt-new-wrap yt-new-section">
            <SectionHeading title={ar?"شو على بالك اليوم؟":"What are you in the mood for?"} subtitle={ar?"اختار نوع الطشة اللي بناسبك.":"Choose the outing that fits your day."} action={ar?"كل التصنيفات":"All categories"} to="/explore"/>
            {optionsStatus==="ready" ? <div className="yt-new-category-grid">
                {choices.map(c=>{const Icon=icons[c.key];return <Link className="yt-new-category" to={categoryTarget(c.id)} key={c.key}><span><Icon size={28} aria-hidden="true"/></span>{c[language]}<small>{categoryHints[c.key][language]}</small></Link>;})}
                <Link className="yt-new-category" to="/outings"><span><UsersRound size={28} aria-hidden="true"/></span>{ar?"طلعات جماعية":"Group outings"}<small>{ar?"يلا مع بعض":"Go together"}</small></Link>
                {choices.length===0 && <Link className="yt-new-category" to="/explore"><span><Compass size={28}/></span>{ar?"استكشف الكل":"Explore all"}</Link>}
            </div> : <p className="yt-new-state" role={optionsStatus==="error"?"alert":"status"}>{optionsStatus==="error"?(ar?"تعذر تحميل التصنيفات.":"Categories unavailable."):(ar?"جاري التحميل...":"Loading categories...")}</p>}
        </section>
        <SponsoredPlacements placement="homepage_banner" language={language} className="yt-new-wrap" limit={1} />
        <section id="experiences" className="yt-new-experiences-band"><div className="yt-new-wrap yt-new-section">
            <SectionHeading title={ar?"تجارب تستحق الاستكشاف":"Find your kind of outing"} subtitle={ar?"أفكار لطلعتك الجاية.":"Discover local places and activities, then check their availability."} action={ar?"تصفح التجارب":"Browse experiences"} to="/explore"/>
            {homeStatus==="ready" ? (experiences.length ? <div className="yt-new-experience-grid">{experiences.slice(0,3).map(e=><ExperienceCard key={e.id} experience={e} language={language} variant="explore" returnTo="/" />)}</div> : <p className="yt-new-state">{ar?"لا توجد تجارب متاحة حالياً.":"No experiences available yet."}</p>) : <div className="yt-new-state" role={homeStatus==="error"?"alert":"status"}>{homeStatus==="error"?(ar?"تعذر تحميل التجارب.":"Unable to load experiences."):(ar?"جاري تحميل التجارب...":"Loading experiences...")}{homeStatus==="error"&&<button type="button" className="yt-new-text-button" onClick={retryHome}>{ar?"إعادة المحاولة":"Try again"}</button>}</div>}
        </div></section>
        <SponsoredPlacements placement="featured" language={language} className="yt-new-wrap" limit={3} />
        <section className="yt-new-wrap yt-new-section yt-new-tools">
            <div className="yt-new-feature-grid">
                <article className="yt-new-group"><div><h2>{ar?"يلا مع أصحابك":"Better together."}</h2><p>{ar?"انضم لطلعة جماعية أو خطط لشيء جديد مع أصحابك.":"Find group outings and meet people who enjoy the same experiences."}</p><Link className="yt-new-gold" to="/outings">{ar?"استكشف الرحلات الجماعية":"Explore group trips"}</Link></div></article>
                <article className="yt-new-planner"><h2>{ar?"محتار وين تروح؟":"Not sure where to go?"}</h2><p>{ar?"خطط حسب اهتماماتك وميزانيتك.":"Find inspiration around your interests and budget."}</p><Link className="yt-new-primary" to="/planner">{ar?"خطط لطلعتك":"Explore planning tools"}</Link></article>
            </div>
            <div className="yt-new-secondary-grid">
                <Link to="/planner?mode=budget" className="yt-new-tool"><Wallet size={25}/><div><h3>{ar?"تحدي الميزانية":"Budget challenge"}</h3><p>{ar?"أفكار طلعات تناسب ميزانيتك.":"Find ideas that fit a set budget."}</p><span>{ar?"استكشف":"Explore"} <ArrowRight size={16}/></span></div></Link>

            </div>
            <details ref={tripsRef} id="group-trips" className="yt-new-disclosure"><summary>{ar?"الطلعات الجماعية القادمة":"Upcoming group trips"}</summary><Link className="yt-new-link" to="/outings">{ar?"كل الطلعات الجماعية":"Browse all group outings"}</Link><EventsCommunitySection language={language}/></details>
            <details ref={moreRef} className="yt-new-disclosure" id="more-ways"><summary>{ar?"طرق أخرى لاكتشاف الأردن والتخطيط":"More ways to explore and plan"}</summary><HomeFeatures language={language}/><WildJordanSection language={language} categories={options.categories}/><JordanJourneySection language={language} locations={options.locations}/><PopularDestinationsSection language={language} locations={options.locations}/><CommunityGallery language={language}/></details>
        </section>
        <section id="destinations" className="yt-new-destination-band"><div className="yt-new-wrap yt-new-section">
            <SectionHeading title={ar?"اكتشف الأردن بطريقتك":"Make a day of it"} subtitle={ar?"أماكن قريبة وتجارب جديدة بتستحق تزورها.":"Explore different parts of Jordan, close to home or further away."} action={ar?"كل الوجهات":"All destinations"} to="/explore"/>
            <DestinationCards destinations={destinations} language={language} locations={options.locations}/>
        </div></section>
        <section className="yt-new-wrap yt-new-section yt-new-offers-section">
            <div className="yt-new-offers-band"><div><h2>{ar?"استمتع بطشتك ووفّر أكثر":"Make the most of your budget."}</h2><p>{ar?"اكتشف العروض المحلية وقارن التجارب قبل الاختيار.":"Find local offers and compare experiences before choosing."}</p></div><Link className="yt-new-outline" to="/offers"><Tag size={18} aria-hidden="true"/>{ar?"استكشف العروض":"Explore offers"}</Link></div>
            <details ref={offersRef} id="local-offers" className="yt-new-disclosure"><summary>{ar?"العروض المتاحة":"Available local offers"}</summary>
                {homeStatus!=="ready" ? <p>{ar?"العروض غير متاحة حالياً.":"Offers are currently unavailable."}</p> : offers.length ? <div className="yt-new-offer-grid">{offers.slice(0,6).map(o=><article key={o.id}><h3>{ar?o.title_ar||o.title_en:o.title_en||o.title_ar}</h3><p>{ar?o.description_ar||o.description_en:o.description_en||o.description_ar}</p>{<Link className="yt-new-link" to={`/offers?offer_id=${o.id}`}>{ar?"عرض التفاصيل":"View offer"}<ArrowRight size={16}/></Link>}</article>)}</div> : <p>{ar?"لا توجد عروض نشطة حالياً.":"No active offers right now."}</p>}
            </details>
        </section>
        <section id="why-ylla-tasha" className="yt-new-wrap yt-new-section yt-new-trust">
            <SectionHeading title={ar?"طريقة أحلى للطلعات":"A better way to go out"} subtitle={ar?"اختار اللي بناسب يومك وخطط بثقة.":"Find what fits your day and make plans with confidence."}/>
            <div className="yt-new-trust-grid">{[
                [ShieldCheck,ar?"منشآت موثقة":"Verified providers",ar?"اكتشف المنشآت المحلية الموثقة.":"Explore verified local businesses."],
                [Wallet,ar?"أسعار واضحة":"Clear pricing",ar?"قارن الأسعار قبل الحجز.":"Compare costs before booking."],
                [Users,ar?"للجميع":"Made for everyone",ar?"طلعات فردية ومع الأصدقاء والعائلة.":"Solo plans, friends and families."]
            ].map(([Icon,title,description])=><article key={title}><Icon size={27} aria-hidden="true"/><div><h3>{title}</h3><p>{description}</p></div></article>)}</div>
        </section>
    </div>;
}
