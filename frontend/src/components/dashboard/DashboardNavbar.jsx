import { useEffect, useRef, useState } from "react";

import {
    Menu,
    House,
    ChevronRight,
    ChevronDown,
    LogOut
} from "lucide-react";

import { Link, useLocation } from "react-router-dom";
import { useOwnerLanguage } from "../../hooks/useOwnerLanguage";
import useAdminCatalogLanguage from "../../hooks/useAdminCatalogLanguage";
import { adminNavigationTitle } from "../../utils/adminIntegrationRules.mjs";

export default function DashboardNavbar({
    portal = "admin",
    title = "Dashboard",
    user,
    isOpen,
    onToggle,
    onLogout
}) {
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);

    const isAdmin = portal === "admin";
    const { ar: ownerArabic, setLanguage, languageBusy, languageError } = useOwnerLanguage();
    const { language: adminLanguage, toggleLanguage: toggleAdminLanguage } = useAdminCatalogLanguage();
    const { pathname } = useLocation();
    const ar = isAdmin ? adminLanguage === "ar" : ownerArabic;

    const firstName = user?.first_name ?? "";
    const lastName = user?.last_name ?? "";

    const initials =
        `${firstName.charAt(0)}${lastName.charAt(0)}`
            .toUpperCase();

    useEffect(() => {
        function handleOutsideClick(event) {
            if (!dropdownRef.current?.contains(event.target)) {
                setDropdownOpen(false);
            }
        }

        function handleEscape(event) {
            if (event.key === "Escape") {
                setDropdownOpen(false);
            }
        }

        document.addEventListener("pointerdown", handleOutsideClick);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("pointerdown", handleOutsideClick);
            document.removeEventListener("keydown", handleEscape);
        };
    }, []);

    return (
        <header className="admin-navbar" lang={ar ? "ar" : "en"}>
            <div className="navbar-left">
                <button
                    type="button"
                    className="btn-icon sidebar-toggle"
                    aria-label={ar ? "فتح القائمة" : "Toggle sidebar"}
                    aria-controls="adminSidebar"
                    aria-expanded={isOpen}
                    onClick={onToggle}
                >
                    <Menu data-lucide="menu" />
                </button>

                <nav
                    className="admin-breadcrumb"
                    aria-label={ar ? "مسار التنقل" : "Breadcrumb"}
                >
                    <Link to={`/${portal}`} aria-label={ar ? "الصفحة الرئيسية للوحة التحكم" : "Dashboard home"}>
                        <House data-lucide="house" />
                    </Link>

                    <ChevronRight data-lucide="chevron-right" />

                    <span>{isAdmin ? (ar ? "الإدارة" : "Admin") : ar ? "المالك" : "Owner"}</span>

                    <ChevronRight data-lucide="chevron-right" />

                    <strong aria-current="page">{isAdmin && ar ? adminNavigationTitle(pathname, title) : title}</strong>
                </nav>
            </div>

            <div className="navbar-right">
                <button type="button" className="yt-dashboard-language" disabled={!isAdmin && languageBusy} onClick={isAdmin ? toggleAdminLanguage : () => setLanguage(ar ? "en" : "ar")} lang={ar ? "en" : "ar"}>{ar ? "English" : "العربية"}</button>

                {!isAdmin && languageError && <span role="status" className="small text-danger">{ar ? "تغيرت اللغة محلياً، تعذر حفظ التفضيل." : "Language changed locally; preference could not be saved."}</span>}
                <div className="navbar-separator" />

                <div className="dropdown" ref={dropdownRef}>
                    <button
                        type="button"
                        className="admin-profile"
                        aria-expanded={dropdownOpen}
                        aria-label={ar ? "قائمة الحساب" : "Account menu"}
                        onClick={() => setDropdownOpen(value => !value)}
                    >
                        <div className="admin-avatar">
                            {initials || "—"}
                        </div>

                        <div className="admin-profile-info">
                            <strong>{firstName} {lastName}</strong>

                            <span>
                                {isAdmin ? (ar ? "مسؤول النظام" : "Administrator") : ar ? "مالك منشأة" : "Business Owner"}
                            </span>
                        </div>

                        <ChevronDown data-lucide="chevron-down" />
                    </button>

                    {dropdownOpen && (
                        <ul
                            className="dropdown-menu dropdown-menu-end show"
                            style={{ right: 0, left: "auto" }}
                        >
                            <li className="dropdown-header">
                                {user?.email}
                            </li>

                            <li>
                                <hr className="dropdown-divider" />
                            </li>

                            {!isAdmin && <li><Link to="/owner/profile" className="dropdown-item" onClick={() => setDropdownOpen(false)}>{ar ? "الملف والإعدادات" : "Profile & settings"}</Link></li>}
                            <li>
                                <button
                                    type="button"
                                    className="dropdown-item text-danger"
                                    disabled={!onLogout}
                                    onClick={() => {
                                        setDropdownOpen(false);
                                        onLogout?.();
                                    }}
                                >
                                    <LogOut data-lucide="log-out" />
                                    {ar ? "تسجيل الخروج" : "Logout"}
                                </button>
                            </li>
                        </ul>
                    )}
                </div>
            </div>
        </header>
    );
}
