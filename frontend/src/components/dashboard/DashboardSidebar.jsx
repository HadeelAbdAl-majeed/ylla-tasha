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
    Settings,
    LogOut
} from "lucide-react";

import { NavLink } from "react-router-dom";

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
    { label: "Trips", icon: Compass, path: "/admin/trips" }
];

export default function DashboardSidebar({
    portal = "admin",
    menu = adminMenu,
    isOpen = false,
    onClose,
    onLogout
}) {
    const isAdmin = portal === "admin";

    return (
        <aside
            id="adminSidebar"
            className={`admin-sidebar ${isOpen ? "is-open" : ""}`}
        >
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
                    {isAdmin ? "ADMIN PORTAL" : "OWNER PORTAL"}
                </span>
            </div>

            <div className="sidebar-navigation">
                <div className="sidebar-section-title">
                    MANAGEMENT
                </div>

                <nav
                    className="sidebar-menu"
                    aria-label={`${portal} navigation`}
                >
                    {menu.map(({ label, icon: Icon, path }) => (
                        <NavLink
                            key={path}
                            to={path}
                            end={path === `/${portal}` || path === `/${portal}/dashboard`}
                            className={({ isActive }) =>
                                `sidebar-link ${isActive ? "active" : ""}`
                            }
                            onClick={onClose}
                        >
                            <Icon data-lucide={label} />
                            <span>{label}</span>
                        </NavLink>
                    ))}
                </nav>
            </div>

            <div className="sidebar-bottom">
                <div className="sidebar-bottom-menu">
                    <span
                        className="sidebar-link sidebar-link-disabled"
                        aria-disabled="true"
                    >
                        <Settings data-lucide="settings" />
                        <span>Settings</span>
                    </span>

                    <button
                        type="button"
                        className="sidebar-link sidebar-logout"
                        onClick={onLogout}
                        disabled={!onLogout}
                    >
                        <LogOut data-lucide="log-out" />
                        <span>Logout</span>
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
