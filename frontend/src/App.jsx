import PublicLayout from "./layouts/PublicLayout";
import HomePage from "./pages/public/HomePage";
import OwnerLayout from "./layouts/OwnerLayout";
import { lazy, Suspense } from "react";

import {
    Routes,
    Route,
    Navigate,
    useNavigate,
    useLocation
} from "react-router-dom";

import Login from "./pages/auth/Login";
import ProtectedRoute from "./routes/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";
import useAuth from "./hooks/useAuth";
import { legacyPlacesTarget } from "./utils/mergedExploreRules.mjs";

const SupportPage = lazy(() => import("./pages/public/SupportPage"));
const PlacesPage = lazy(() => import("./pages/public/PlacesPage"));
const OffersPage = lazy(() => import("./pages/public/OffersPage"));
const PlannerPage = lazy(() => import("./pages/public/PlannerPage"));
const GoWithMePage = lazy(() => import("./pages/public/GoWithMePage"));
const AdminLocalGuides = lazy(() => import("./pages/admin/AdminLocalGuides"));
const GroupOutingsPage = lazy(() => import("./pages/public/GroupOutingsPage"));
const CustomerAccountPage = lazy(() => import("./pages/public/CustomerAccountPage"));
const PasswordRecoveryPage = lazy(() => import("./pages/auth/PasswordRecoveryPage"));
const CustomerAuthPage = lazy(() => import("./pages/auth/CustomerAuthPage"));
const ExperienceDetailsPage = lazy(() => import("./pages/public/ExperienceDetailsPage"));
const ExplorePage = lazy(() => import("./pages/public/ExplorePage"));

const AdminOperationsOverview = lazy(() =>
    import("./pages/admin/AdminOperationsOverview")
);

const AdminOperationsRecords = lazy(() =>
    import("./pages/admin/AdminOperationsRecords")
);

const AdminSubscriptions = lazy(() =>
    import("./pages/admin/AdminSubscriptions")
);

const AdminAdvertisements = lazy(() =>
    import("./pages/admin/AdminAdvertisements")
);

const AdminWithdrawals = lazy(() =>
    import("./pages/admin/AdminWithdrawals")
);

const AdminSettlements = lazy(() =>
    import("./pages/admin/AdminSettlements")
);

const AdminRefunds = lazy(() =>
    import("./pages/admin/AdminRefunds")
);

const AdminPayments = lazy(() =>
    import("./pages/admin/AdminPayments")
);

const AdminFinanceDashboard = lazy(() =>
    import("./pages/admin/AdminFinanceDashboard")
);

const AdminDashboard = lazy(() =>
    import("./pages/admin/AdminDashboard")
);

const AdminUsers = lazy(() =>
    import("./pages/admin/AdminUsers")
);

const AdminCategories = lazy(() =>
    import("./pages/admin/AdminCategories")
);

const AdminLocations = lazy(() =>
    import("./pages/admin/AdminLocations")
);

const AdminBusinesses = lazy(() =>
    import("./pages/admin/AdminBusinesses")
);

const AdminServices = lazy(() =>
    import("./pages/admin/AdminServices")
);

const AdminVerifications = lazy(() =>
    import("./pages/admin/AdminVerifications")
);

const AdminBookings = lazy(() =>
    import("./pages/admin/AdminBookings")
);

const OwnerDashboard = lazy(() =>
    import("./pages/owner/OwnerDashboard")
);

const OwnerBusinesses = lazy(() =>
    import("./pages/owner/OwnerBusinesses")
);

const OwnerServices = lazy(() =>
    import("./pages/owner/OwnerServices")
);

const OwnerAvailability = lazy(() =>
    import("./pages/owner/OwnerAvailability")
);

const OwnerBookings = lazy(() =>
    import("./pages/owner/OwnerBookings")
);

const OwnerVerifications = lazy(() =>
    import("./pages/owner/OwnerVerifications")
);

const OwnerMedia = lazy(() =>
    import("./pages/owner/OwnerMedia")
);

const OwnerOffers = lazy(() =>
    import("./pages/owner/OwnerOffers")
);

const OwnerReviews = lazy(() =>
    import("./pages/owner/OwnerReviews")
);

const OwnerSubscriptions = lazy(() =>
    import("./pages/owner/OwnerSubscriptions")
);

const OwnerAdvertisements = lazy(() =>
    import("./pages/owner/OwnerAdvertisements")
);

const OwnerWallet = lazy(() =>
    import("./pages/owner/OwnerWallet")
);

const OwnerWithdrawals = lazy(() =>
    import("./pages/owner/OwnerWithdrawals")
);

const OwnerProfile = lazy(() => import("./pages/owner/OwnerProfile"));

const pageTitles = {
    dashboard: "Dashboard",
    users: "Users",
    categories: "Categories",
    locations: "Locations",
    businesses: "Businesses",
    services: "Services",
    verifications: "Verifications",
    bookings: "Bookings",
    finance: "Financial Dashboard",
    payments: "Payments",
    refunds: "Refunds",
    settlements: "Settlements",
    withdrawals: "Withdrawals",
    advertisements: "Advertisements",
    subscriptions: "Subscriptions",
    operations: "Operations",
    availability: "Availability Slots",
    offers: "Offers",
    "ai-plans": "AI Plans",
    ledger: "Financial Ledger",
    reviews: "Reviews",
    reports: "Reports",
    trips: "Trips",
    "local-guides": "Local guide applications"
};

function AdminLayout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const currentPage = location.pathname
        .split("/")
        .filter(Boolean)[1];

    const title = pageTitles[currentPage] ?? "Dashboard";

    async function handleLogout() {
        try {
            await logout();

            navigate("/admin/login", {
                replace: true
            });
        } catch {
            window.alert("Unable to logout. Please try again.");
        }
    }

    return (
        <DashboardLayout
            portal="admin"
            title={title}
            user={user}
            onLogout={handleLogout}
        />
    );
}

function LegacyPlacesRedirect() {
    const { search, hash } = useLocation();
    return <Navigate replace to={legacyPlacesTarget(search, hash)} />;
}

function LegacyActivityRedirect() {
    return <Navigate replace to="/explore" />;
}

function PageLoading() {
    return (
        <div className="dashboard-loading" role="status">
            Loading page...
        </div>
    );
}

export default function App() {
    return (
        <Suspense fallback={<PageLoading />}>
            <Routes>

                <Route
                    path="/"
                    element={<PublicLayout />}
                >
                    <Route index element={<HomePage />} />
                    <Route path="help" element={<SupportPage kind="help" />} />
                    <Route path="contact" element={<SupportPage kind="contact" />} />
                    <Route path="privacy" element={<SupportPage kind="privacy" />} />
                    <Route path="terms" element={<SupportPage kind="terms" />} />
                    <Route path="cancellation-policy" element={<SupportPage kind="cancellation" />} />

                    <Route path="places" element={<LegacyPlacesRedirect />} />
                    <Route path="places/:id" element={<LegacyActivityRedirect />} />
                    <Route path="activities/*" element={<LegacyActivityRedirect />} />
                    <Route path="destinations" element={<PlacesPage />} />
                    <Route path="explore" element={<ExplorePage />} />
                    <Route path="experiences/:id" element={<ExperienceDetailsPage />} />
                    <Route path="offers" element={<OffersPage />} />
                    <Route path="planner" element={<PlannerPage />} />
                    <Route path="go-with-me" element={<GoWithMePage />} />
                    <Route path="outings" element={<GroupOutingsPage />} />
                    <Route path="outings/new" element={<GroupOutingsPage mode="create" />} />
                    <Route path="outings/:id" element={<GroupOutingsPage mode="detail" />} />
                    <Route path="outings/:id/edit" element={<GroupOutingsPage mode="edit" />} />
                    <Route path="account/outings" element={<CustomerAccountPage />} />
                    <Route path="account/outings/:outingId" element={<CustomerAccountPage />} />
                    <Route path="account" element={<CustomerAccountPage />} />
                    <Route path="account/owner-application" element={<CustomerAccountPage />} />
                    <Route path="account/settings" element={<CustomerAccountPage />} />
                    <Route path="account/saved" element={<CustomerAccountPage />} />
                    <Route path="account/reviews" element={<CustomerAccountPage />} />
                    <Route path="account/reports" element={<CustomerAccountPage />} />
                    <Route path="account/payments" element={<CustomerAccountPage />} />
                    <Route path="account/notifications" element={<CustomerAccountPage />} />
                    <Route path="account/bookings" element={<CustomerAccountPage />} />
                    <Route path="account/bookings/:bookingId" element={<CustomerAccountPage />} />
                </Route>

                <Route path="/forgot-password" element={<PasswordRecoveryPage key="forgot" />} />
                <Route path="/reset-password" element={<PasswordRecoveryPage key="reset" reset />} />
                <Route path="/login" element={<CustomerAuthPage mode="login" />} />
                <Route path="/register" element={<CustomerAuthPage mode="register" />} />

                <Route
                    path="/admin/login"
                    element={<Login />}
                />

                <Route
                    path="/owner/login"
                    element={<Navigate to="/login?portal=owner" replace />}
                />

                <Route element={<ProtectedRoute portal="owner" />}>

                    <Route
                        path="/owner"
                        element={<OwnerLayout />}
                    >
                        <Route
                            index
                            element={<Navigate to="dashboard" replace />}
                        />

                        <Route
                            path="dashboard"
                            element={<OwnerDashboard />}
                        />

                        <Route
                            path="businesses"
                            element={<OwnerBusinesses />}
                        />

                        <Route
                            path="services"
                            element={<OwnerServices />}
                        />

                        <Route
                            path="availability"
                            element={<OwnerAvailability />}
                        />

                        <Route
                            path="bookings"
                            element={<OwnerBookings />}
                        />

                        <Route
                            path="verifications"
                            element={<OwnerVerifications />}
                        />

                        <Route
                            path="media"
                            element={<OwnerMedia />}
                        />

                        <Route
                            path="offers"
                            element={<OwnerOffers />}
                        />

                        <Route
                            path="reviews"
                            element={<OwnerReviews />}
                        />

                        <Route
                            path="subscriptions"
                            element={<OwnerSubscriptions />}
                        />

                        <Route
                            path="advertisements"
                            element={<OwnerAdvertisements />}
                        />

                        <Route
                            path="wallet"
                            element={<OwnerWallet />}
                        />

                        <Route
                            path="withdrawals"
                            element={<OwnerWithdrawals />}
                        />
                        <Route path="profile" element={<OwnerProfile />} />
                    </Route>

                </Route>

                <Route element={<ProtectedRoute portal="admin" />}>

                    <Route
                        path="/admin"
                        element={<AdminLayout />}
                    >
                        <Route
                            index
                            element={<Navigate to="dashboard" replace />}
                        />

                        <Route
                            path="dashboard"
                            element={<AdminDashboard />}
                        />

                        <Route
                            path="users"
                            element={<AdminUsers />}
                        />

                        <Route
                            path="categories"
                            element={<AdminCategories />}
                        />

                        <Route path="locations" element={<AdminLocations />} />

                        <Route path="businesses" element={<AdminBusinesses />} />

                        <Route path="services" element={<AdminServices />} />

                        <Route path="verifications" element={<AdminVerifications />} />

                        <Route path="bookings" element={<AdminBookings />} />

                        <Route path="operations" element={<AdminOperationsOverview />} />
                        <Route path="availability" element={<AdminOperationsRecords kind="availability" />} />
                        <Route path="offers" element={<AdminOperationsRecords kind="offers" />} />
                        <Route path="ai-plans" element={<AdminOperationsRecords kind="ai-plans" />} />
                        <Route path="ledger" element={<AdminOperationsRecords kind="ledger" />} />
                        <Route path="reviews" element={<AdminOperationsRecords kind="reviews" />} />
                        <Route path="reports" element={<AdminOperationsRecords kind="reports" />} />
                        <Route path="trips" element={<AdminOperationsRecords kind="trips" />} />
                        <Route path="local-guides" element={<AdminLocalGuides />} />

                        <Route
                            path="payments"
                            element={<AdminPayments />}
                        />

                        <Route
                            path="refunds"
                            element={<AdminRefunds />}
                        />

                        <Route
                            path="settlements"
                            element={<AdminSettlements />}
                        />

                        <Route
                            path="withdrawals"
                            element={<AdminWithdrawals />}
                        />

                        <Route
                            path="advertisements"
                            element={<AdminAdvertisements />}
                        />

                        <Route
                            path="subscriptions"
                            element={<AdminSubscriptions />}
                        />

                        <Route
                            path="finance"
                            element={<AdminFinanceDashboard />}
                        />

                    </Route>

                </Route>

                <Route
                    path="*"
                    element={<h1>404 - Page not found</h1>}
                />

            </Routes>
        </Suspense>
    );
}
