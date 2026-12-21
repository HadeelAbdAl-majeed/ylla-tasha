import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import useAuth from "../../../hooks/useAuth";
import { getUserPortal } from "../../../utils/authRules";
import { customerAuthPath } from "../../../utils/customerAuthRules.mjs";

import {
    Globe,
    ChevronDown,
    Bell,
    Heart,
    UserRound,
    Menu,
    X,
    Sparkles,
    Trophy
} from "lucide-react";

export default function PublicNavbar({
    language,
    onLanguageChange
}) {
    const [menuOpen, setMenuOpen] = useState(false);
    const ar = language === "ar";
    const { pathname, search, state } = useLocation();
    const { user, loading, logout } = useAuth();
    const [signingOut, setSigningOut] = useState(false);
    const [accountError, setAccountError] = useState("");
    const portal = getUserPortal(user);

    async function signOut() {
        if (signingOut) return;
        setSigningOut(true);
        setAccountError("");
        try { await logout(); }
        catch { setAccountError(ar ? "تعذر تسجيل الخروج. أعد المحاولة." : "Unable to sign out. Try again."); }
        finally { setSigningOut(false); }
    }

    const navigation = [
        {
            label: ar ? "استكشف" : "Explore",
            href: "/explore"
        },
        {
            label: ar ? "يلا معي" : "Go With Me",
            href: "/#upcoming-events"
        },
        {
            label: ar ? "خطط رحلتك" : "AI Planner",
            href: "/#ai-planner",
            icon: Sparkles
        },
        {
            label: ar ? "تحدي الميزانية" : "Budget Challenge",
            href: "/#budget-challenge",
            icon: Trophy
        }
    ];

    return (
        <header className="yt-navbar">
            <div className="yt-container yt-navbar-inner">

                <Link
                    to="/"
                    className="yt-navbar-brand"
                    aria-label="Ylla Tasha Home"
                    onClick={() => setMenuOpen(false)}
                >
                    <img
                        src="/images/brand/logo-horizontal.png"
                        alt="Ylla Tasha"
                    />
                </Link>

                <nav
                    id="yt-main-navigation"
                    aria-label={ar ? "القائمة الرئيسية" : "Main navigation"}
                    className={`yt-navbar-links ${
                        menuOpen ? "is-open" : ""
                    }`}
                >
                    {navigation.map(item => {
                        const Icon = item.icon;

                        return (
                            <Link
                                key={item.href}
                                to={item.href}
                                aria-current={item.href === pathname ? "page" : undefined}
                                onClick={() => setMenuOpen(false)}
                            >
                                {item.label}

                                {Icon && (
                                    <Icon
                                        size={17}
                                        className="yt-nav-accent"
                                        aria-hidden="true"
                                    />
                                )}
                            </Link>
                        );
                    })}
                </nav>

                <div className="yt-navbar-actions">

                    <button
                        type="button"
                        className="yt-language-button"
                        onClick={onLanguageChange}
                        aria-label={ar
                            ? "AR — Switch to English"
                            : "EN — التبديل إلى العربية"}
                    >
                        <Globe size={18} />

                        <span>
                            {ar ? "AR" : "EN"}
                        </span>

                        <ChevronDown size={12} />
                    </button>

                    <button
                        type="button"
                        className="yt-icon-button yt-notification-button"
                        aria-label={ar ? "الإشعارات" : "Notifications"}
                        disabled
                    >
                        <Bell size={21} strokeWidth={1.8} />
                    </button>

                    <button
                        type="button"
                        className="yt-icon-button yt-navbar-favorite"
                        aria-label={ar ? "المفضلة" : "Favorites"}
                        disabled
                    >
                        <Heart size={22} strokeWidth={1.8} />
                    </button>

                    {loading ? <button type="button" className="yt-profile-button" aria-label={ar ? "جاري تحميل الحساب" : "Loading account"} disabled><UserRound size={20} /></button>
                        : portal ? <details className="yt-navbar-account">
                            <summary className="yt-profile-button" aria-label={ar ? "قائمة الحساب" : "Account menu"}><UserRound size={20} /></summary>
                            <div className="yt-navbar-account-panel">
                                <strong>{user.first_name} {user.last_name}</strong>
                                {["admin", "owner"].includes(portal) && <Link to={`/${portal}/dashboard`}>{ar ? "لوحة التحكم" : "Dashboard"}</Link>}
                                <button type="button" disabled={signingOut} onClick={signOut}>{ar ? "تسجيل الخروج" : "Sign out"}</button>
                                {accountError && <p role="alert">{accountError}</p>}
                            </div>
                        </details> : <Link className="yt-profile-button" aria-label={ar ? "تسجيل الدخول" : "Sign in"} to={customerAuthPath("login", pathname + search, state?.returnTo)}><UserRound size={20} /></Link>}

                    <button
                        type="button"
                        className="yt-icon-button yt-mobile-menu"
                        aria-label={ar ? "القائمة" : "Menu"}
                        aria-expanded={menuOpen}
                        aria-controls="yt-main-navigation"
                        onClick={() => setMenuOpen(value => !value)}
                    >
                        {menuOpen
                            ? <X size={24} />
                            : <Menu size={24} />}
                    </button>

                </div>
            </div>
        </header>
    );
}