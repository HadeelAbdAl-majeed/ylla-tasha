import { useState } from "react";
import {
    LayoutDashboard,
    Users,
    Layers,
    MapPin,
    Building2,
    BriefcaseBusiness,
    ShieldCheck,
    CalendarDays,
    Wallet,
    CreditCard,
    Undo2,
    Megaphone,
    Activity,
    CalendarClock,
    Tag,
    Sparkles,
    BookOpen,
    MessageSquare,
    Flag,
    Compass,
    House,
    ChevronDown,
    X,
    LogOut
} from "lucide-react";

import { NavLink, useLocation } from "react-router-dom";
import { useOwnerLanguage } from "../../hooks/useOwnerLanguage";
import useAdminCatalogLanguage from "../../hooks/useAdminCatalogLanguage";
import { adminArabicLabels, adminArabicGroups } from "../../utils/adminIntegrationRules.mjs";
import { ownerArabicGroups } from "../../utils/ownerIntegrationRules.mjs";
import { groupPortalMenu, portalLinkActive } from "../../utils/navigationRules.mjs";
import "../../styles/design-system/navigation.css";

const adminMenu = [
    { label: "Dashboard", icon: LayoutDashboard, path: "/admin/dashboard" },
    { label: "Users", icon: Users, path: "/admin/users" },
    { label: "Categories", icon: Layers, path: "/admin/categories" },
    { label: "Locations", icon: MapPin, path: "/admin/locations" },
    { label: "Businesses", icon: Building2, path: "/admin/businesses" },
    { label: "Services", icon: BriefcaseBusiness, path: "/admin/services" },
    { label: "Verifications", icon: ShieldCheck, path: "/admin/verifications" },
    { label: "Bookings", icon: CalendarDays, path: "/admin/bookings" },
    { label: "Finance", icon: Wallet, path: "/admin/finance" },
    { label: "Payments", icon: CreditCard, path: "/admin/payments" },
    { label: "Refunds", icon: Undo2, path: "/admin/refunds" },
    { label: "Settlements", icon: CreditCard, path: "/admin/settlements" },
    { label: "Withdrawals", icon: Wallet, path: "/admin/withdrawals" },
    { label: "Advertisements", icon: Megaphone, path: "/admin/advertisements" },
    { label: "Subscriptions", icon: CreditCard, path: "/admin/subscriptions" },
    { label: "Operations", icon: Activity, path: "/admin/operations" },
    { label: "Availability", icon: CalendarClock, path: "/admin/availability" },
    { label: "Offers", icon: Tag, path: "/admin/offers" },
    { label: "AI Plans", icon: Sparkles, path: "/admin/ai-plans" },
    { label: "Financial Ledger", icon: BookOpen, path: "/admin/ledger" },
    { label: "Reviews", icon: MessageSquare, path: "/admin/reviews" },
    { label: "Reports", icon: Flag, path: "/admin/reports" },
    { label: "Trips", icon: Compass, path: "/admin/trips" },
    { label: "Local Guides", icon: Compass, path: "/admin/local-guides" }
];

function PortalItem({ item, portal, onClose }) {
    const { label, icon: Icon, path } = item;
    return (
        <NavLink to={path} end={path === `/${portal}/dashboard`} className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`} onClick={onClose}>
            <Icon data-lucide={label} aria-hidden="true" />
            <span>{label}</span>
        </NavLink>
    );
}

function PortalGroup({ group, portal, pathname, onClose }) {
    const active = group.items.some(item => portalLinkActive(item.path, pathname));
    const [open, setOpen] = useState(active || group.key === "overview");
    return (
        <details className="yt-portal-group" open={open} onToggle={event => setOpen(event.currentTarget.open)}>
            <summary>{group.title}<ChevronDown aria-hidden="true" /></summary>
            <div>{group.items.map(item => <PortalItem key={item.path} item={item} portal={portal} onClose={onClose} />)}</div>
        </details>
    );
}

export default function DashboardSidebar({
    portal = "admin",
    menu = adminMenu,
    isOpen = false,
    onClose,
    onLogout
}) {
    const isAdmin = portal === "admin";
    const { pathname } = useLocation();
    const { ar: ownerArabic } = useOwnerLanguage();
    const { language } = useAdminCatalogLanguage();
    const ar = isAdmin ? language === "ar" : ownerArabic;
    const localizedMenu = isAdmin && ar ? menu.map(item => ({ ...item, label: adminArabicLabels[item.path.split("/").pop()] ?? item.label })) : menu;
    const groupLabels = isAdmin ? adminArabicGroups : ownerArabicGroups;
    const groups = groupPortalMenu(portal, localizedMenu).map(group => ar ? { ...group, title: groupLabels[group.key] ?? group.title } : group);

    return (
        <aside
            id="adminSidebar"
            lang={ar ? "ar" : "en"}
            className={`admin-sidebar ${isOpen ? "is-open" : ""}`}
        >
            <button type="button" className="yt-portal-close" aria-label={ar ? "إغلاق القائمة" : "Close navigation"} onClick={onClose}>
                <X size={20} aria-hidden="true" />
            </button>
            <div className="sidebar-brand">
                <NavLink
                    to={`/${portal}`}
                    className="sidebar-brand-link"
                    onClick={onClose}
                >
                    <img
                        src="/images/admin/dashboard/logo-sidebar.png"
                        alt="Ylla-Tasha"
                        className="sidebar-transparent-logo"
                    />
                </NavLink>

                <span className="sidebar-portal">
                    {isAdmin ? (ar ? "بوابة الإدارة" : "ADMIN PORTAL") : ar ? "بوابة المالك" : "OWNER PORTAL"}
                </span>
            </div>

            <div className="sidebar-navigation">
                <div className="sidebar-section-title">
                    {ar ? "القائمة" : "NAVIGATION"}
                </div>

                <nav
                    className="sidebar-menu"
                    aria-label={ar ? "قائمة التنقل" : `${portal} navigation`}
                >
                    {groups.map(group => group.key === "overview"
                        ? group.items.map(item => <PortalItem key={item.path} item={item} portal={portal} onClose={onClose} />)
                        : <PortalGroup key={group.key} group={group} portal={portal} pathname={pathname} onClose={onClose} />
                    )}
                </nav>
            </div>

            <div className="sidebar-bottom">
                <div className="sidebar-bottom-menu">
                    <NavLink to="/" end className="sidebar-link" onClick={onClose}>
                        <House data-lucide="house" aria-hidden="true" />
                        <span>{ar ? "عرض الموقع العام" : "View public website"}</span>
                    </NavLink>

                    <button
                        type="button"
                        className="sidebar-link sidebar-logout"
                        onClick={onLogout}
                        disabled={!onLogout}
                    >
                        <LogOut data-lucide="log-out" />
                        <span>{ar ? "تسجيل الخروج" : "Logout"}</span>
                    </button>
                </div>

                <div
                    className="sidebar-decoration"
                    aria-hidden="true"
                >
                    <svg
                viewBox="0 0 274 120"
                xmlns="http://www.w3.org/2000/svg"
            >

                <g fill="#D9A441" opacity=".09">

                    <path d="M0 85 L45 30 L95 80 L145 18
                             L205 80 L274 35 V120 H0 Z"/>

                </g>

                <g
                    stroke="#D9A441"
                    strokeWidth="1.2"
                    strokeLinejoin="round"
                    fill="none"
                    opacity=".55"
                >

                    <path d="M0 85 L45 30 L95 80 L145 18
                             L205 80 L274 35"/>

                    <path d="M0 105 Q60 85 125 105
                             T274 95"/>

                    <path d="M0 115 Q80 100 150 115
                             T274 105"/>

                    <path d="M20 96 V65 H35 V96"/>

                    <path d="M38 96 V55 H53 V96"/>

                    <path d="M56 96 V70 H71 V96"/>

                    <path d="M90 53 L137 28 L184 53 Z"/>

                    <path d="M95 58 H179 V63 H95 Z"/>

                    <path d="M101 63 V98 H111 V63"/>

                    <path d="M122 63 V98 H132 V63"/>

                    <path d="M142 63 V98 H152 V63"/>

                    <path d="M163 63 V98 H173 V63"/>

                    <path d="M94 98 H180 V103 H94 Z"/>

                    <path d="M87 103 H187 V108 H87 Z"/>

                    <path d="M133 98 V81 Q137 73 141 81 V98"/>

                    <path d="M210 96 V58 H224 V96"/>

                    <path d="M229 96 V69 H243 V96"/>

                    <path d="M207 58 H227"/>

                    <path d="M226 69 H246"/>

                </g>

            </svg>
                </div>
            </div>
        </aside>
    );
}
