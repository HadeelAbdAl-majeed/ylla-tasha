import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import DashboardSidebar from "../components/dashboard/DashboardSidebar";
import DashboardNavbar from "../components/dashboard/DashboardNavbar";
import DashboardFooter from "../components/dashboard/DashboardFooter";

import "../styles/legacy/admin.css";

export default function DashboardLayout(props) {
    const location = useLocation();

    return (
        <DashboardShell
            key={location.key}
            {...props}
        />
    );
}

function DashboardShell({
    portal = "admin",
    title = "Dashboard",
    menu,
    user,
    onLogout,
    children
}) {
    const [sidebarOpen, setSidebarOpen] = useState(false);

    useEffect(() => {
        document.body.classList.add("admin-body");

        return () => {
            document.body.classList.remove(
                "admin-body",
                "sidebar-open"
            );
        };
    }, []);

    useEffect(() => {
        document.body.classList.toggle(
            "sidebar-open",
            sidebarOpen
        );

        function handleEscape(event) {
            if (event.key === "Escape") {
                setSidebarOpen(false);
            }
        }

        document.addEventListener("keydown", handleEscape);

        return () => {
            document.body.classList.remove("sidebar-open");

            document.removeEventListener(
                "keydown",
                handleEscape
            );
        };
    }, [sidebarOpen]);

    function closeSidebar() {
        setSidebarOpen(false);
    }

    function toggleSidebar() {
        setSidebarOpen(previous => !previous);
    }

    return (
        <div className="admin-wrapper">

            <DashboardSidebar
                portal={portal}
                menu={menu ?? (portal === "owner" ? [] : undefined)}
                isOpen={sidebarOpen}
                onClose={closeSidebar}
                onLogout={onLogout}
            />

            <div
                className={`admin-overlay ${
                    sidebarOpen ? "is-visible" : ""
                }`}
                onClick={closeSidebar}
                aria-hidden="true"
            />

            <div className="admin-main">

                <DashboardNavbar
                    portal={portal}
                    title={title}
                    user={user}
                    isOpen={sidebarOpen}
                    onToggle={toggleSidebar}
                    onLogout={onLogout}
                />

                <main className="admin-content">
                    {children ?? <Outlet />}
                </main>

                <DashboardFooter portal={portal} />

            </div>

        </div>
    );
}
