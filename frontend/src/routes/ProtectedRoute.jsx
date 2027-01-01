import { Navigate, Outlet } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { canAccessPortal } from "../utils/authRules";

export default function ProtectedRoute({
    portal = "admin",
}) {
    const { user, loading, sessionError } = useAuth();

    if (loading) {
        return (
            <p role="status">
                Checking your session...
            </p>
        );
    }

    if (sessionError) {
        return (
            <div className="alert alert-danger" role="alert">
                <p>{sessionError}</p>

                <button
                    type="button"
                    className="btn btn-outline-danger"
                    onClick={() => window.location.reload()}
                >
                    Retry
                </button>
            </div>
        );
    }

    if (!canAccessPortal(user, portal)) {
        return (
            <Navigate
                to={portal === "owner" ? "/login?portal=owner" : `/${portal}/login`}
                replace
            />
        );
    }

    return <Outlet />;
}