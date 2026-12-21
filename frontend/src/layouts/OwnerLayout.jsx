import {
    useNavigate,
    useLocation,
} from "react-router-dom";

import {
    LayoutDashboard,
    Building2,
    BriefcaseBusiness,
    CalendarDays,
    CalendarCheck,
    ShieldCheck,
    Images,
    Tag,
    MessageSquare,
    CreditCard,
    Megaphone,
    Wallet,
    Banknote,
} from "lucide-react";

import DashboardLayout from "./DashboardLayout";
import useAuth from "../hooks/useAuth";

const ownerMenu = [
    {
        label: "Dashboard",
        icon: LayoutDashboard,
        path: "/owner/dashboard",
    },
    {
        label: "My Businesses",
        icon: Building2,
        path: "/owner/businesses",
    },
    {
        label: "Services",
        icon: BriefcaseBusiness,
        path: "/owner/services",
    },
    {
        label: "Availability",
        icon: CalendarDays,
        path: "/owner/availability",
    },
    {
        label: "Bookings",
        icon: CalendarCheck,
        path: "/owner/bookings",
    },
    {
        label: "Verifications",
        icon: ShieldCheck,
        path: "/owner/verifications",
    },
    {
        label: "Media",
        icon: Images,
        path: "/owner/media",
    },
    {
        label: "Offers",
        icon: Tag,
        path: "/owner/offers",
    },
    {
        label: "Reviews",
        icon: MessageSquare,
        path: "/owner/reviews",
    },
    {
        label: "Subscriptions",
        icon: CreditCard,
        path: "/owner/subscriptions",
    },
    {
        label: "Advertisements",
        icon: Megaphone,
        path: "/owner/advertisements",
    },
    {
        label: "Wallet",
        icon: Wallet,
        path: "/owner/wallet",
    },
    {
        label: "Withdrawals",
        icon: Banknote,
        path: "/owner/withdrawals",
    },
];

const pageTitles = {
    dashboard: "Dashboard",
    businesses: "My Businesses",
    services: "Services",
    availability: "Availability",
    bookings: "Bookings",
    verifications: "Verifications",
    media: "Media",
    offers: "Offers",
    reviews: "Reviews",
    subscriptions: "Subscriptions",
    advertisements: "Advertisements",
    wallet: "Wallet",
    withdrawals: "Withdrawals",
};

export default function OwnerLayout() {
    const { user, logout } = useAuth();

    const navigate = useNavigate();
    const location = useLocation();

    const page = location.pathname
        .split("/")
        .filter(Boolean)[1];

    async function handleLogout() {
        try {
            await logout();

            navigate("/owner/login", {
                replace: true,
            });
        } catch {
            window.alert(
                "Unable to logout. Please try again."
            );
        }
    }

    return (
        <DashboardLayout
            portal="owner"
            title={pageTitles[page] ?? "Dashboard"}
            menu={ownerMenu}
            user={user}
            onLogout={handleLogout}
        />
    );
}