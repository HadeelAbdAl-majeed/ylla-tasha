import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Globe, Menu, X, UserRound, ChevronDown } from "lucide-react";
import ProfileAvatar from "./ProfileAvatar";
import NotificationBell from "../notifications/NotificationBell";
import useAuth from "../../../hooks/useAuth";
import { getUserPortal } from "../../../utils/authRules";
import { customerAuthPath } from "../../../utils/customerAuthRules.mjs";
import { publicNavigation, publicLinkState } from "../../../utils/navigationRules.mjs";
import "../../../styles/public/components/theme-shell.css";
import "../../../styles/design-system/navigation.css";

export default function PublicNavbar(props) {
    const location = useLocation();
    return <PublicNavigation key={location.key} location={location} {...props} />;
}

function PublicNavigation({ language, onLanguageChange, location }) {
    const ar = language === "ar";
    const { pathname, search, state, hash } = location;
    const { user, loading, logout } = useAuth();
    const portal = getUserPortal(user);
    const [menuOpen, setMenuOpen] = useState(false);
    const [signingOut, setSigningOut] = useState(false);
    const [accountError, setAccountError] = useState("");
    const headerRef = useRef(null);
    const accountRef = useRef(null);
    const accountTrigger = useRef(null);
    const menuTrigger = useRef(null);
    const login = customerAuthPath("login", pathname + search, state?.returnTo);
    const register = customerAuthPath("register", pathname + search, state?.returnTo);
    const links = publicNavigation(language);

    function closeMenus() {
        setMenuOpen(false);
        if (accountRef.current) accountRef.current.open = false;
    }

    useEffect(() => {
        function outside(event) {
            if (!headerRef.current?.contains(event.target)) setMenuOpen(false);
            if (accountRef.current && !accountRef.current.contains(event.target)) accountRef.current.open = false;
        }
        function escape(event) {
            if (event.key !== "Escape") return;
            if (accountRef.current?.open) {
                accountRef.current.open = false;
                accountTrigger.current?.focus();
            } else if (menuOpen) {
                setMenuOpen(false);
                menuTrigger.current?.focus();
            }
        }
        function resize(event) {
            if (event.matches) setMenuOpen(false);
        }
        const desktop = window.matchMedia("(min-width: 1241px)");
        document.addEventListener("pointerdown", outside);
        document.addEventListener("keydown", escape);
        desktop.addEventListener("change", resize);
        return () => {
            document.removeEventListener("pointerdown", outside);
            document.removeEventListener("keydown", escape);
            desktop.removeEventListener("change", resize);
        };
    }, [menuOpen]);

    async function signOut() {
        if (signingOut) return;
        setSigningOut(true);
        setAccountError("");
        try {
            await logout();
            closeMenus();
        } catch {
            setAccountError(ar ? "تعذر تسجيل الخروج. أعد المحاولة." : "Unable to sign out. Try again.");
        } finally {
            setSigningOut(false);
        }
    }

    function renderLink(link) {
        const { active, current } = publicLinkState(link.to, pathname, hash);
        return <Link key={link.key} to={link.to} data-active={active || undefined} aria-current={current} onClick={closeMenus}>{link.label}</Link>;
    }

    return (
        <header className="yt-new-nav yt-mega-nav" ref={headerRef}>
            <div className="yt-new-nav-inner">
                <Link className="yt-new-brand" to="/" aria-label={ar ? "يلا طشة، الرئيسية" : "Ylla Tasha Home"} onClick={closeMenus}>
                    <img src="/images/brand/logo-horizontal.png" alt="Ylla Tasha" />
                </Link>
                <nav id="yt-main-navigation" aria-label={ar ? "القائمة الرئيسية" : "Main navigation"} className={`yt-new-navigation${menuOpen ? " is-open" : ""}`}>
                    <div className="yt-mega-desktop-links">{links.map(renderLink)}</div>
                    <div className="yt-mega-mobile-links">
                        <div className="yt-mega-mobile-heading">{ar ? "استكشف" : "Discover"}</div>
                        {links.filter(link => link.group === "discover").map(renderLink)}
                        <div className="yt-mega-mobile-heading">{ar ? "خطط طشتك" : "Plan"}</div>
                        {links.filter(link => link.group === "plan").map(renderLink)}
                        {!loading && !portal && <>
                            <div className="yt-mega-mobile-heading">{ar ? "الحساب" : "Account"}</div>
                            <Link to={login} onClick={closeMenus}>{ar ? "تسجيل الدخول" : "Log in"}</Link>
                            <Link className="yt-new-mobile-join" to={register} onClick={closeMenus}>{ar ? "انضم الآن" : "Join now"}</Link>
                        </>}
                        <span className="yt-mega-mobile-currency">{ar ? "الأردن" : "Jordan"}</span>
                    </div>
                </nav>
                <div className="yt-new-nav-actions">
                    <button type="button" className="yt-new-language" onClick={onLanguageChange} aria-label={ar ? "Switch to English" : "التبديل إلى العربية"}>
                        <Globe size={16} aria-hidden="true" />{ar ? "EN" : "عربي"}
                    </button>
                    
                    {!loading && ["customer", "owner"].includes(portal) && <NotificationBell key={user.id} ar={ar} onClick={closeMenus} />}
                    {loading ? <button className="yt-profile-button" disabled type="button" aria-label={ar ? "جاري تحميل الحساب" : "Loading account"}><UserRound size={20} aria-hidden="true" /></button>
                        : portal ? <details className="yt-new-account" ref={accountRef} onToggle={event => { if (event.currentTarget.open) setMenuOpen(false); }}>
                            <summary className="yt-profile-button" ref={accountTrigger} aria-label={ar ? "قائمة الحساب" : "Account menu"}>
                                <ProfileAvatar user={user} variant="navbar"/><span className="yt-mega-account-label">{ar ? "حسابي" : "My account"}</span><ChevronDown size={15} aria-hidden="true" />
                            </summary>
                            <div className="yt-new-account-panel">
                                <div className="yt-profile-menu-identity"><ProfileAvatar user={user} variant="menu"/><strong>{user.first_name} {user.last_name}</strong></div>
                                {["customer", "owner"].includes(portal) && <>
                                    <Link to="/account" onClick={closeMenus}>{ar ? "حسابي" : "My account"}</Link>
                                    <Link to="/account/bookings" onClick={closeMenus}>{ar ? "حجوزاتي" : "My bookings"}</Link>
                                    <Link to="/account/notifications" onClick={closeMenus}>{ar ? "الإشعارات" : "Notifications"}</Link>
                                    <Link to="/account/payments" onClick={closeMenus}>{ar ? "مدفوعاتي" : "My payments"}</Link>
                                    <Link to="/account/outings" onClick={closeMenus}>{ar ? "طلعاتي" : "My outings"}</Link>
                                    <Link to="/account/saved" onClick={closeMenus}>{ar ? "المفضلة" : "Saved items"}</Link>
                                    <Link to="/account/reviews" onClick={closeMenus}>{ar ? "تقييماتي" : "My reviews"}</Link>
                                    <Link to="/account/reports" onClick={closeMenus}>{ar ? "بلاغاتي" : "My reports"}</Link>
                                </>}
                                {["admin", "owner"].includes(portal) && <Link to={`/${portal}/dashboard`} onClick={closeMenus}>{ar ? "لوحة التحكم" : "Dashboard"}</Link>}
                                <button type="button" disabled={signingOut} onClick={signOut}>{ar ? "تسجيل الخروج" : "Sign out"}</button>
                                {accountError && <p role="alert">{accountError}</p>}
                            </div>
                        </details> : <>
                            <Link className="yt-profile-button yt-mega-guest-login" to={login} onClick={closeMenus}>{ar ? "دخول" : "Log in"}</Link>
                            <Link className="yt-new-join" to={register} onClick={closeMenus}>{ar ? "انضم الآن" : "Join now"}</Link>
                        </>}
                    <button type="button" className="yt-new-menu" ref={menuTrigger} aria-label={ar ? "القائمة" : "Menu"} aria-expanded={menuOpen} aria-controls="yt-main-navigation" onClick={() => {
                        if (accountRef.current) accountRef.current.open = false;
                        setMenuOpen(value => !value);
                    }}>{menuOpen ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}</button>
                </div>
            </div>
        </header>
    );
}
